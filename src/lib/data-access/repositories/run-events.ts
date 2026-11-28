import { and, asc, eq, gt, max } from "drizzle-orm"

import type { RunEvent } from "@/lib/contracts"

import type { AccountScope, SystemScope } from "../context"
import { runEvents } from "../tables"

// One writer appends to a run's journal at a time (the worker holding its
// lease), so the next sequence number is the current maximum plus one; the
// primary key refuses a duplicate.
export async function appendRunEvent(
  scope: SystemScope,
  input: {
    runId: string
    accountId: string
    step: string
    outcome: RunEvent["outcome"]
  }
) {
  const [{ last }] = await scope.tx
    .select({ last: max(runEvents.sequence) })
    .from(runEvents)
    .where(eq(runEvents.runId, input.runId))
  const [row] = await scope.tx
    .insert(runEvents)
    .values({ ...input, sequence: (last ?? 0) + 1 })
    .returning()
  return row
}

export function listRunEvents(
  scope: AccountScope,
  runId: string,
  after = 0
) {
  return scope.tx
    .select()
    .from(runEvents)
    .where(
      and(
        eq(runEvents.accountId, scope.accountId),
        eq(runEvents.runId, runId),
        gt(runEvents.sequence, after)
      )
    )
    .orderBy(asc(runEvents.sequence))
}
