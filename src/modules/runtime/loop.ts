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
  // the model of an id other than "default" (the one in `model`)
  modelFor?: (id: string) => LanguageModel | undefined
  // the model id of each step type; defaults to the parameter
  stepModels?: Record<StepType, string>
  // aborted when the run ends or its time limit passes
  signal?: AbortSignal
  // filled with one line per performed action, so a run that ends
  // failed still tells what it did
  performed?: string[]
  maxSteps?: number
}

export type RuntimeResult =
  | { ok: true; output?: string }
  | { ok: false; reason: ReasonCode }

// Nobody waits on a single call of a run, whose own limit is in minutes, so a
// slow answer is given time rather than failing the run
const modelTimeoutMs = 60_000

export type StepType = "action" | "answer"

// The model a step type uses: the configured one for "default", otherwise
// the model of its id.
function modelOf(
  type: StepType,
  deps: RuntimeDeps,
  model: { db: Database; model: LanguageModel }
) {
  const id = (deps.stepModels ??
    parameters.modelByStepType)[type]
  if (id === "default") return model
  const other = deps.modelFor?.(id)
  if (!other) throw new Error(`no model for ${id}`)
  return { db: model.db, model: other }
}

type Run = {
  id: string
  accountId: string
  permissionSnapshot: string[]
}

// One run: the no-op action for the skeleton agent, otherwise a loop in
// which the model asks for actions from the snapshot, the gateway performs
// and journals them, and the model answers when it needs no more. The
// worker records only a failure to reach the gateway.
export function executeRun(
  run: Run,
  deps: RuntimeDeps
): Promise<RuntimeResult> {
  return runUnder(run, stoppable(deps))
}

// The run's dependencies as an aborted attempt sees them: it can neither
// perform an action nor journal one, so an attempt that outlives its lease
// or its time limit leaves no trace. A call in flight is abandoned.
function stoppable(deps: RuntimeDeps): RuntimeDeps {
  const { signal } = deps
  if (!signal) return deps
  const live = () => {
    if (signal.aborted)
      throw new Error("run attempt aborted")
  }
  return {
    ...deps,
    gateway: {
      issueToken: async (id) => {
        live()
        return deps.gateway.issueToken(id, signal)
      },
      perform: async (call) => {
        live()
        return deps.gateway.perform(call, signal)
      },
    },
    journal: async (step, outcome) => {
      if (!signal.aborted) await deps.journal(step, outcome)
    },
  }
}

async function runUnder(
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
      const asking = modelOf("action", deps, model)
      const generated = await generate(asking, {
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
        // The model needs no more actions. When the answer step has a model
        // of its own, that model writes the answer from the conversation.
        const answering = modelOf("answer", deps, model)
        if (answering.model === asking.model) {
          return { ok: true, output: reply.text }
        }
        const answered = await generate(answering, {
          purpose: "run",
          accountId: run.accountId,
          runId: run.id,
          messages,
          timeoutMs: modelTimeoutMs,
          signal: deps.signal,
        })
        return answered.ok
          ? { ok: true, output: answered.reply.text }
          : { ok: false, reason: "service_error" }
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
        // A name that is not "app.action" is refused here, journaled,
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
        // A transient failure of an action safe to repeat is retried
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
        // the run was cancelled or removed: stop between steps
        if (
          response.status === "refused" &&
          response.reason === "run is not active"
        ) {
          return { ok: false, reason: "service_error" }
        }
        // an action that failed ends the run with its reason;
        // a refused one goes back to the model
        if (response.status === "failed") {
          return { ok: false, reason: response.reason }
        }
        if (response.status === "performed") {
          deps.performed?.push(
            `${request.name}: ${JSON.stringify(response.result)}`
          )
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
