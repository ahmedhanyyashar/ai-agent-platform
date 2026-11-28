import { and, eq } from "drizzle-orm"

import type { ReasonCode } from "@/lib/contracts"

import type { Executor } from "../client"
import { runs } from "../tables"

export type RunRow = typeof runs.$inferSelect

export async function createRun(
  db: Executor,
  input: { accountId: string; agentId: string }
) {
  const [row] = await db
    .insert(runs)
    .values(input)
    .returning()
  return row
}

export async function getRun(
  db: Executor,
  accountId: string,
  id: string
) {
  const [row] = await db
    .select()
    .from(runs)
    .where(
      and(eq(runs.accountId, accountId), eq(runs.id, id))
    )
  return row ?? null
}

// A run changes only while it is running; a finished run stays as it is.
export async function finishRun(
  db: Executor,
  id: string,
  outcome:
    | { status: "completed" }
    | { status: "failed"; reason: ReasonCode }
) {
  const [row] = await db
    .update(runs)
    .set({
      status: outcome.status,
      failureReason:
        outcome.status === "failed" ? outcome.reason : null,
      endedAt: new Date(),
      leaseOwner: null,
      leaseExpiresAt: null,
    })
    .where(and(eq(runs.id, id), eq(runs.status, "running")))
    .returning()
  return row ?? null
}
