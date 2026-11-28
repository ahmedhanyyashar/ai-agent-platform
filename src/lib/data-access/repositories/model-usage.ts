import { and, eq, gte, sql } from "drizzle-orm"

import type { AccountScope } from "../context"
import { modelUsage } from "../tables"

export type UsageInput = {
  purpose: string
  runId?: string | null
  inputTokens: number
  outputTokens: number
  outcome: "ok" | "transient" | "invalid" | "budget"
}

export async function recordUsage(
  scope: AccountScope,
  input: UsageInput
) {
  await scope.tx.insert(modelUsage).values({
    accountId: scope.accountId,
    purpose: input.purpose,
    runId: input.runId ?? null,
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
    outcome: input.outcome,
  })
}

// Tokens used by one run, or by the account since a time.
export async function tokensUsed(
  scope: AccountScope,
  filter: { runId: string } | { since: Date }
) {
  const [row] = await scope.tx
    .select({
      total: sql<number>`coalesce(sum(${modelUsage.inputTokens} + ${modelUsage.outputTokens}), 0)::int`,
    })
    .from(modelUsage)
    .where(
      and(
        eq(modelUsage.accountId, scope.accountId),
        "runId" in filter
          ? eq(modelUsage.runId, filter.runId)
          : gte(modelUsage.at, filter.since)
      )
    )
  return row.total
}
