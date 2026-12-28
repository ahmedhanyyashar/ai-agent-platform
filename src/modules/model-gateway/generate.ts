import {
  generateText,
  Output,
  type LanguageModel,
} from "ai"
import type { ZodType } from "zod"

import type { Database } from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"

import {
  budgetFor,
  spentBudget,
  type Budget,
} from "./budgets"
import { actionName, toolsFor } from "./calls"
import { meter, modelName } from "./metering"
import { conversation, redactMessages } from "./redaction"
import { limitedSignal } from "./timeouts"
import type {
  ActionDefinition,
  Message,
  ModelReply,
} from "./types"

export type GenerateRequest = {
  purpose: string
  accountId: string
  runId?: string
  messages: Message[]
  actions?: ActionDefinition[]
  // values known to be secret in this call
  secrets?: string[]
  timeoutMs: number
  // the run's signal: aborting it ends the call
  signal?: AbortSignal
  // extra attempts after a transient failure or invalid output
  retries?: number
  // when given, the model must answer with an object of this schema, which
  // the call validates, so an invalid object is never returned
  expect?: ZodType
  budget?: Budget
}

export type GenerateResult =
  | { ok: true; reply: ModelReply; parsed?: unknown }
  | {
      ok: false
      reason: "transient" | "invalid_output" | "budget"
    }

const log = createLogger({ module: "model-gateway" })

// The single path to a reasoning service, any AI SDK language
// model. Prompts are redacted, budgets are checked before each call, a
// timeout or provider error is a transient failure, an answer that does not
// match the expected schema is retried, and every attempt is metered from
// the usage the SDK reports.
export async function generate(
  deps: { db: Database; model: LanguageModel },
  request: GenerateRequest
): Promise<GenerateResult> {
  const { db, model } = deps
  const { accountId, runId, purpose } = request
  const record = (
    outcome: "ok" | "transient" | "invalid" | "budget",
    usage?: ModelReply["usage"]
  ) =>
    meter(db, accountId, {
      purpose,
      model: modelName(model),
      runId,
      inputTokens: usage?.inputTokens ?? 0,
      outputTokens: usage?.outputTokens ?? 0,
      outcome,
    })
  const messages = redactMessages(
    request.messages,
    request.secrets
  )
  const tools = toolsFor(request.actions ?? [])
  const attempts = (request.retries ?? 1) + 1

  let last: "transient" | "invalid_output" = "transient"
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (
      await spentBudget(
        db,
        accountId,
        runId,
        request.budget ?? budgetFor()
      )
    ) {
      await record("budget")
      return { ok: false, reason: "budget" }
    }
    let result
    try {
      result = await generateText({
        model,
        ...conversation(messages),
        tools,
        ...(request.expect
          ? {
              output: Output.object({
                schema: request.expect,
              }),
            }
          : {}),
        abortSignal: limitedSignal(
          request.timeoutMs,
          request.signal
        ),
        maxRetries: 0,
      })
    } catch (error) {
      // an answer that does not match the schema is not a service failure
      const invalid =
        request.expect !== undefined &&
        isInvalidOutput(error)
      // the error's name and status only: its text can hold the prompt
      log.warn("model call failed", {
        purpose,
        runId,
        error:
          error instanceof Error ? error.name : "unknown",
        status: (error as { statusCode?: number })
          .statusCode,
      })
      await record(invalid ? "invalid" : "transient")
      last = invalid ? "invalid_output" : "transient"
      continue
    }
    const usage = {
      inputTokens: result.usage.inputTokens ?? 0,
      outputTokens: result.usage.outputTokens ?? 0,
    }
    let parsed: unknown
    if (request.expect) {
      try {
        parsed = result.output
      } catch {
        await record("invalid", usage)
        last = "invalid_output"
        continue
      }
    }
    await record("ok", usage)
    return {
      ok: true,
      reply: {
        text: result.text,
        actionRequests: result.toolCalls.map((call) => ({
          name: actionName(call.toolName),
          arguments: call.input,
        })),
        usage,
      },
      parsed,
    }
  }
  return { ok: false, reason: last }
}

function isInvalidOutput(error: unknown) {
  return (
    error instanceof Error &&
    /output|object|schema|parse/i.test(
      error.name + error.message
    )
  )
}
