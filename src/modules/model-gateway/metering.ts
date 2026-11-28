import {
  recordUsage,
  withAccount,
  type Database,
  type UsageInput,
} from "@/lib/data-access"
import { recordMetric } from "@/lib/telemetry"

// CR-3: every call writes one usage record, whatever its outcome.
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
