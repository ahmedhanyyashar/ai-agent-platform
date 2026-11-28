import {
  and,
  count,
  eq,
  gte,
  inArray,
  ne,
  sql,
} from "drizzle-orm"

import {
  reasonExplanations,
  type ReasonCode,
} from "@/lib/contracts"

import type { AccountScope, SystemScope } from "../context"
import { accounts, runs } from "../tables"
import { getAgent } from "./agents"

export type RunRow = typeof runs.$inferSelect

// Null when the agent is not the account's.
export async function createRun(
  scope: AccountScope,
  agentId: string,
  permissionSnapshot: string[] = [],
  options: {
    agentVersion?: number
    requestKey?: string
  } = {}
) {
  if (!(await getAgent(scope, agentId))) return null
  const [row] = await scope.tx
    .insert(runs)
    .values({
      accountId: scope.accountId,
      agentId,
      permissionSnapshot,
      agentVersion: options.agentVersion ?? 0,
      requestKey: options.requestKey ?? null,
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

export async function findRunByKey(
  scope: AccountScope,
  requestKey: string
) {
  const [row] = await scope.tx
    .select()
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.requestKey, requestKey)
      )
    )
  return row ?? null
}

export async function hasOpenRun(
  scope: AccountScope,
  agentId: string
) {
  const [row] = await scope.tx
    .select({ n: count() })
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.agentId, agentId),
        inArray(runs.status, ["queued", "running"])
      )
    )
  return row.n > 0
}

// FR-51: runs queued since a time; a skipped run never counts, and a retry
// is part of its run, so neither adds to it.
export async function countQueuedRunsSince(
  scope: AccountScope,
  since: Date
) {
  const [row] = await scope.tx
    .select({ n: count() })
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        gte(runs.queuedAt, since),
        ne(runs.status, "skipped")
      )
    )
  return row.n
}

export async function isSuspended(scope: AccountScope) {
  const [row] = await scope.tx
    .select({ at: accounts.suspendedAt })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
  return Boolean(row?.at)
}

// BR-25 serialization: the account row is locked for the rest of the
// transaction, so concurrent requests of one account decide one at a time.
export async function lockAccount(scope: AccountScope) {
  await scope.tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
    .for("update")
}

// BR-32: runs queued today by every account (skipped ones excluded). The
// platform-wide count crosses accounts, so it is a function that sees all
// rows and returns only the number.
export async function countRunsQueuedToday(
  scope: AccountScope
) {
  const result = await scope.tx.execute<{ n: number }>(
    sql`select runs_queued_today() as n`
  )
  return Number(result.rows[0].n)
}
