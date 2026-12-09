import type { LanguageModel } from "ai"

import {
  recordUsage,
  withAccount,
  type Database,
  type UsageInput,
} from "@/lib/data-access"
import { recordMetric } from "@/lib/telemetry"

// The name a model goes by in usage records.
export const modelName = (model: LanguageModel) =>
  typeof model === "string" ? model : model.modelId

// Every call writes one usage record, whatever its outcome.
export async function meter(
  db: Database,
  accountId: string,
  usage: UsageInput
) {
  await withAccount(db, accountId, (scope) =>
    recordUsage(scope, usage)
  )
  recordMetric("model.calls", 1, {
    purpose: usage.purpose,
    outcome: usage.outcome,
  })
  recordMetric(
    "model.tokens",
    usage.inputTokens + usage.outputTokens,
    { purpose: usage.purpose }
  )
}
