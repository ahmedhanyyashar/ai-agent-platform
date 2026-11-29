import type { LanguageModel } from "ai"

import { parameters } from "@/lib/config"
import type { ReasonCode, RunEvent } from "@/lib/contracts"
import type { Database } from "@/lib/data-access"
import type { Logger } from "@/lib/telemetry"
import {
  generate,
  type Message,
} from "@/modules/model-gateway"

import {
  buildContext,
  type RunConfiguration,
} from "./context"
import type { GatewayClient } from "./gateway-client"

export type RuntimeDeps = {
  gateway: GatewayClient
  log: Logger
  journal(
    step: string,
    outcome: RunEvent["outcome"]
  ): Promise<void>
  // the agent's configuration version; null for the skeleton agent
  config?: RunConfiguration | null
  // replaces the opening messages of the conversation (a chat read run)
  opening?: Message[]
  model?: { db: Database; model: LanguageModel }
  // aborted when the run ends or its time limit passes
  signal?: AbortSignal
  maxSteps?: number
}

export type RuntimeResult =
  | { ok: true; output?: string }
  | { ok: false; reason: ReasonCode }

const modelTimeoutMs = 8_000

type Run = {
  id: string
  accountId: string
  permissionSnapshot: string[]
}

// One run: the no-op action for the skeleton agent, otherwise a loop in
// which the model asks for actions from the snapshot, the gateway performs
// and journals them, and the model answers when it needs no more. The
// worker records only a failure to reach the gateway.
export async function executeRun(
  run: Run,
  deps: RuntimeDeps
): Promise<RuntimeResult> {
  if (!deps.config) return noopRun(run, deps)
  if (!deps.model)
    return { ok: false, reason: "service_error" }
  const { config, model, gateway, log } = deps
  const { messages: built, actions } = buildContext(
    config,
    run.permissionSnapshot
  )
  const messages: Message[] = [...(deps.opening ?? built)]
  let retries = 0
  try {
    const runToken = await gateway.issueToken(run.id)
    for (
      let step = 0;
      step < (deps.maxSteps ?? 10);
      step++
    ) {
      const generated = await generate(model, {
        purpose: "run",
        accountId: run.accountId,
        runId: run.id,
        messages,
        actions,
        timeoutMs: modelTimeoutMs,
        signal: deps.signal,
      })
      if (!generated.ok) {
        return { ok: false, reason: "service_error" }
      }
      const { reply } = generated
      if (reply.actionRequests.length === 0) {
        return { ok: true, output: reply.text }
      }
      messages.push({
        role: "assistant",
        content: reply.text,
      })
      for (const [
        i,
        request,
      ] of reply.actionRequests.entries()) {
        const [app, ...rest] = request.name.split(".")
        // BR-3: a name that is not "app.action" is refused here, journaled,
        // and goes back to the model like any other refusal
        if (!app || !rest.join(".")) {
          await deps.journal(request.name, "refused")
          messages.push({
            role: "user",
            content: `${request.name} was refused: not an action of this run`,
          })
          continue
        }
        const call = {
          runToken,
          app,
          action: rest.join("."),
          arguments:
            (request.arguments as Record<
              string,
              unknown
            >) ?? {},
          idempotencyKey: `${run.id}:${step}:${i}`,
        }
        let response = await gateway.perform(call)
        // FR-46: a transient failure of an action safe to repeat is retried
        // within the same run, as often as the retry count allows
        while (
          response.status === "failed" &&
          response.retryable &&
          retries < parameters.automaticRetriesPerRun
        ) {
          retries++
          await deps.journal(
            `retry:${request.name}`,
            "started"
          )
          response = await gateway.perform(call)
        }
        // the run was cancelled or removed: stop between steps (FR-48)
        if (
          response.status === "refused" &&
          response.reason === "run is not active"
        ) {
          return { ok: false, reason: "service_error" }
        }
        // an action that failed ends the run with its reason (FR-47,
        // FR-86); a refused one goes back to the model
        if (response.status === "failed") {
          return { ok: false, reason: response.reason }
        }
        messages.push({
          role: "user",
          content:
            response.status === "performed"
              ? `${request.name} result: ${JSON.stringify(response.result)}`
              : `${request.name} was refused: ${response.reason}`,
        })
      }
    }
    // the model never settled on an answer
    return { ok: false, reason: "invalid_result" }
  } catch (error) {
    log.warn("gateway call failed", { error })
    await deps.journal("gateway", "failed")
    return { ok: false, reason: "service_error" }
  }
}

// The skeleton run: one action through the gateway, which journals the
// attempt and its outcome.
async function noopRun(
  run: Run,
  deps: RuntimeDeps
): Promise<RuntimeResult> {
  const step = "fake.noop"
  try {
    const runToken = await deps.gateway.issueToken(run.id)
    const response = await deps.gateway.perform({
      runToken,
      app: "fake",
      action: "noop",
      arguments: {},
      idempotencyKey: `${run.id}:${step}`,
    })
    if (response.status === "failed") {
      return { ok: false, reason: response.reason }
    }
    return response.status === "refused"
      ? { ok: false, reason: "app_error" }
      : { ok: true }
  } catch (error) {
    deps.log.warn("gateway call failed", { step, error })
    await deps.journal(step, "failed")
    return { ok: false, reason: "service_error" }
  }
}
