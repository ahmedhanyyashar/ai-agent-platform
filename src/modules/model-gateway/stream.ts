import { streamText, type LanguageModel } from "ai"

import type { Database } from "@/lib/data-access"

import { budgetFor, spentBudget } from "./budgets"
import { meter, modelName } from "./metering"
import { conversation, redactMessages } from "./redaction"
import { limitedSignal } from "./timeouts"
import type { Message } from "./types"

// A streamed answer for chat, through the same gateway rules as
// `generate`: prompts redacted, the budget checked first, a time limit, and
// one usage record whatever the outcome. `onEnd` receives the full text.
export async function streamAnswer(
  deps: { db: Database; model: LanguageModel },
  request: {
    purpose: string
    accountId: string
    messages: Message[]
    secrets?: string[]
    timeoutMs: number
    onEnd?: (text: string) => Promise<void>
  }
) {
  const { db, model } = deps
  const { accountId, purpose } = request
  if (
    await spentBudget(db, accountId, undefined, budgetFor())
  ) {
    await meter(db, accountId, {
      purpose,
      model: modelName(model),
      inputTokens: 0,
      outputTokens: 0,
      outcome: "budget",
    })
    return null
  }
  return streamText({
    model,
    ...conversation(
      redactMessages(request.messages, request.secrets)
    ),
    abortSignal: limitedSignal(request.timeoutMs),
    maxRetries: 0,
    onEnd: async (event) => {
      await meter(db, accountId, {
        purpose,
        model: modelName(model),
        inputTokens: event.usage.inputTokens ?? 0,
        outputTokens: event.usage.outputTokens ?? 0,
        outcome: "ok",
      })
      await request.onEnd?.(event.text)
    },
    onError: async () => {
      await meter(db, accountId, {
        purpose,
        model: modelName(model),
        inputTokens: 0,
        outputTokens: 0,
        outcome: "transient",
      })
    },
  })
}
