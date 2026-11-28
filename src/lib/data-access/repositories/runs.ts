import { and, eq } from "drizzle-orm"

import {
  reasonExplanations,
  type ReasonCode,
} from "@/lib/contracts"

import type { AccountScope, SystemScope } from "../context"
import { runs } from "../tables"
import { getAgent } from "./agents"

export type RunRow = typeof runs.$inferSelect

// Null when the agent is not the account's.
export async function createRun(
  scope: AccountScope,
  agentId: string,
  permissionSnapshot: string[] = []
) {
  if (!(await getAgent(scope, agentId))) return null
  const [row] = await scope.tx
    .insert(runs)
    .values({
      accountId: scope.accountId,
      agentId,
      permissionSnapshot,
    })
    .returning()
  return row
}

export async function getRun(
  scope: AccountScope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.id, id)
      )
    )
  return row ?? null
}

// The gateway's view of a run: whether it may still act and what it may do.
export async function getRunForGateway(
  scope: SystemScope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(runs)
    .where(eq(runs.id, id))
  return row ?? null
}

// A run changes only while it is running; a finished run stays as it is.
export async function finishRun(
  scope: SystemScope,
  id: string,
  outcome:
    | { status: "completed" }
    | { status: "failed"; reason: ReasonCode }
) {
  const [row] = await scope.tx
    .update(runs)
    .set({
      status: outcome.status,
      failureReason:
        outcome.status === "failed" ? outcome.reason : null,
      failureExplanation:
        outcome.status === "failed"
          ? reasonExplanations[outcome.reason]
          : null,
      endedAt: new Date(),
      leaseOwner: null,
      leaseExpiresAt: null,
    })
    .where(and(eq(runs.id, id), eq(runs.status, "running")))
    .returning()
  return row ?? null
}
