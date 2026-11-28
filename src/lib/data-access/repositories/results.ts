import { and, eq } from "drizzle-orm"

import type { RunResult } from "@/lib/contracts"

import type { AccountScope, SystemScope } from "../context"
import { results } from "../tables"

// Stored in the same transaction that completes the run.
export async function insertResult(
  scope: SystemScope,
  input: {
    runId: string
    accountId: string
    result: RunResult
  }
) {
  await scope.tx.insert(results).values({
    runId: input.runId,
    accountId: input.accountId,
    sections: input.result.sections,
    references: input.result.references,
  })
}

export async function getResult(
  scope: AccountScope,
  runId: string
) {
  const [row] = await scope.tx
    .select()
    .from(results)
    .where(
      and(
        eq(results.accountId, scope.accountId),
        eq(results.runId, runId)
      )
    )
  return row ?? null
}
