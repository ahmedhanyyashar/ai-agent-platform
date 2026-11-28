import { and, asc, eq, gt, max } from "drizzle-orm"

import type { RunEvent } from "@/lib/contracts"

import type { Database, Executor } from "../client"
import { runEvents } from "../tables"

// One writer appends to a run's journal at a time (the worker holding its
// lease), so the next sequence number is the current maximum plus one; the
// primary key refuses a duplicate.
export async function appendRunEvent(
  db: Database,
  input: {
    runId: string
    accountId: string
    step: string
    outcome: RunEvent["outcome"]
  }
) {
  return db.transaction(async (tx) => {
    const [{ last }] = await tx
      .select({ last: max(runEvents.sequence) })
      .from(runEvents)
      .where(eq(runEvents.runId, input.runId))
    const [row] = await tx
      .insert(runEvents)
      .values({ ...input, sequence: (last ?? 0) + 1 })
      .returning()
    return row
  })
}

export async function listRunEvents(
  db: Executor,
  runId: string,
  after = 0
) {
  return db
    .select()
    .from(runEvents)
    .where(
      and(
        eq(runEvents.runId, runId),
        gt(runEvents.sequence, after)
      )
    )
    .orderBy(asc(runEvents.sequence))
}
