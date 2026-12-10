import { and, eq, gte, sql } from "drizzle-orm"

import type { AccountScope } from "../context"
import { modelUsage } from "../tables"

export type UsageInput = {
  purpose: string
  model?: string | null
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
    model: input.model ?? null,
    runId: input.runId ?? null,
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
    outcome: input.outcome,
  })
}

// The input and output tokens the metering recorded for one run.
export async function usageOfRun(
  scope: AccountScope,
  runId: string
) {
  const [row] = await scope.tx
    .select({
      inputTokens: sql<number>`coalesce(sum(${modelUsage.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${modelUsage.outputTokens}), 0)::int`,
    })
    .from(modelUsage)
    .where(
      and(
        eq(modelUsage.accountId, scope.accountId),
        eq(modelUsage.runId, runId)
      )
    )
  return row
}

// The tokens the metering recorded for one run, one row per model named in
// its records (a record from before the name was kept has none).
export async function usageOfRunByModel(
  scope: AccountScope,
  runId: string
) {
  return scope.tx
    .select({
      model: modelUsage.model,
      inputTokens: sql<number>`coalesce(sum(${modelUsage.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${modelUsage.outputTokens}), 0)::int`,
    })
    .from(modelUsage)
    .where(
      and(
        eq(modelUsage.accountId, scope.accountId),
        eq(modelUsage.runId, runId)
      )
    )
    .groupBy(modelUsage.model)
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
