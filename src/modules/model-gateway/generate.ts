import type { ZodType } from "zod"

import type { Database } from "@/lib/data-access"

import {
  budgetFor,
  spentBudget,
  type Budget,
} from "./budgets"
import { meter } from "./metering"
import type {
  ActionDefinition,
  Message,
  ProviderReply,
  ReasoningProvider,
} from "./providers/interface"
import { redactMessages } from "./redaction"
import { withTimeout } from "./timeouts"

export type GenerateRequest = {
  purpose: string
  accountId: string
  runId?: string
  messages: Message[]
  actions?: ActionDefinition[]
  // values known to be secret in this call
  secrets?: string[]
  timeoutMs: number
  // extra attempts after a transient failure or unparseable output
  retries?: number
  // when given, the reply text must be JSON that parses against it
  expect?: ZodType
  budget?: Budget
}

export type GenerateResult =
  | { ok: true; reply: ProviderReply; parsed?: unknown }
  | {
      ok: false
      reason: "transient" | "invalid_output" | "budget"
    }

function parseReply(text: string, schema: ZodType) {
  try {
    return schema.safeParse(JSON.parse(text))
  } catch {
    return { success: false as const }
  }
}

// IF-3, IF-8: the single path to a reasoning service. Prompts are redacted,
// budgets are checked before each call, a timeout or provider error is a
// transient failure, unparseable output is retried, and every attempt is
// metered.
export async function generate(
  deps: { db: Database; provider: ReasoningProvider },
  request: GenerateRequest
): Promise<GenerateResult> {
  const { db, provider } = deps
  const { accountId, runId, purpose } = request
  const record = (
    outcome: "ok" | "transient" | "invalid" | "budget",
    reply?: ProviderReply
  ) =>
    meter(db, accountId, {
      purpose,
      runId,
      inputTokens: reply?.usage.inputTokens ?? 0,
      outputTokens: reply?.usage.outputTokens ?? 0,
      outcome,
    })
  const messages = redactMessages(
    request.messages,
    request.secrets
  )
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
    let reply: ProviderReply
    try {
      reply = await withTimeout(
        request.timeoutMs,
        (signal) =>
          provider.generate(
            { messages, actions: request.actions ?? [] },
            signal
          )
      )
    } catch {
      await record("transient")
      last = "transient"
      continue
    }
    if (!request.expect) {
      await record("ok", reply)
      return { ok: true, reply }
    }
    const parsed = parseReply(reply.text, request.expect)
    if (parsed.success) {
      await record("ok", reply)
      return { ok: true, reply, parsed: parsed.data }
    }
    await record("invalid", reply)
    last = "invalid_output"
  }
  return { ok: false, reason: last }
}
