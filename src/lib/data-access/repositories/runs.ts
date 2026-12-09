import {
  and,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  lt,
  lte,
  ne,
  sql,
} from "drizzle-orm"

import {
  reasonExplanations,
  type ReasonCode,
} from "@/lib/contracts"

import type { AccountScope, SystemScope } from "../context"
import {
  accounts,
  agents,
  agentVersions,
  runs,
} from "../tables"
import { getAgent } from "./agents"
import { notifyRunFailed } from "./notifications"

export type RunRow = typeof runs.$inferSelect

// A chat read-only run is the worker's way of reading for an answer; it is
// not an agent run, so it takes no part in the run list, the dashboard, the
// quota, the open-run rule or the failure notifications.
export const agentRun = eq(runs.mode, "run")

// Null when the agent is not the account's.
export async function createRun(
  scope: AccountScope,
  agentId: string,
  permissionSnapshot: string[] = [],
  options: {
    agentVersion?: number
    requestKey?: string
    mode?: "run" | "read_only"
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
      mode: options.mode ?? "run",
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
    })
    .where(and(eq(runs.id, id), eq(runs.status, "running")))
    .returning()
  if (row?.status === "failed" && row.mode === "run")
    await notifyRunFailed(scope, row)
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
        agentRun,
        inArray(runs.status, ["queued", "running"])
      )
    )
  return row.n > 0
}

// Runs queued since a time; a skipped run never counts, and a retry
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
        agentRun,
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

// An account whose deletion was requested starts no run.
export async function isDeleting(scope: AccountScope) {
  const [row] = await scope.tx
    .select({ at: accounts.deletionRequestedAt })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
  return Boolean(row?.at)
}

// Serialization: the account row is locked for the rest of the
// transaction, so concurrent requests of one account decide one at a time.
export async function lockAccount(scope: AccountScope) {
  await scope.tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
    .for("update")
}

// Runs queued today by every account (skipped ones excluded). The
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

// The configuration a run executes with: the agent version it started with
//. Null for the skeleton agent, which has no saved version.
export async function getRunConfiguration(
  scope: SystemScope,
  run: { agentId: string; agentVersion: number }
) {
  const [row] = await scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.agentId, run.agentId),
        eq(agentVersions.version, run.agentVersion)
      )
    )
  return row ?? null
}

// The worker takes the run of its job: a queued run starts, and a running
// one whose earlier attempt died is taken again. Null when the run has ended
// (completed, failed, cancelled) or is gone.
export async function startRun(
  scope: SystemScope,
  id: string
) {
  const [row] = await scope.tx
    .update(runs)
    .set({
      status: "running",
      startedAt: sql`coalesce(${runs.startedAt}, now())`,
    })
    .where(
      and(
        eq(runs.id, id),
        inArray(runs.status, ["queued", "running"])
      )
    )
    .returning()
  return row ?? null
}

// A run whose job died for good (its last attempt crashed, lost its
// heartbeat or ran out of time): past the time limit it fails with
// timed_out, otherwise with service_error. A run that has ended stays as it
// is.
export async function failAbandonedRun(
  scope: SystemScope,
  id: string,
  now: Date,
  limitSeconds: number
) {
  const run = await getRunForGateway(scope, id)
  if (!run || !["queued", "running"].includes(run.status))
    return null
  const reason =
    run.startedAt &&
    run.startedAt.getTime() <
      now.getTime() - limitSeconds * 1000
      ? "timed_out"
      : "service_error"
  const [row] = await scope.tx
    .update(runs)
    .set({
      status: "failed",
      failureReason: reason,
      failureExplanation: reasonExplanations[reason],
      endedAt: now,
    })
    .where(
      and(
        eq(runs.id, id),
        inArray(runs.status, ["queued", "running"])
      )
    )
    .returning()
  if (row?.mode === "run") await notifyRunFailed(scope, row)
  return row ?? null
}

export async function isDemoAccount(scope: AccountScope) {
  const [row] = await scope.tx
    .select({ demo: accounts.demo })
    .from(accounts)
    .where(eq(accounts.id, scope.accountId))
  return row?.demo === true
}

// A stored schedule that is not manual: the text "manual" or the JSON of a
// manual schedule both mean none.
export const hasSchedule = () =>
  sql`${agentVersions.schedule} not in ('manual', '{"kind":"manual"}')`

// Every agent whose current configuration has a schedule.
export async function listScheduledAgents(
  scope: SystemScope
) {
  return scope.tx
    .select({
      accountId: agents.accountId,
      agentId: agents.id,
    })
    .from(agents)
    .innerJoin(
      agentVersions,
      and(
        eq(agentVersions.agentId, agents.id),
        eq(agentVersions.version, agents.currentVersion)
      )
    )
    .where(hasSchedule())
}

// The agent and its current configuration, the agent row locked so two
// schedulers take turns. Null when another holds it or it has no schedule.
export async function lockScheduledAgent(
  scope: AccountScope,
  agentId: string
) {
  const [agent] = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.id, agentId)
      )
    )
    .for("update", { skipLocked: true })
  if (!agent) return null
  const [version] = await scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.agentId, agent.id),
        eq(agentVersions.version, agent.currentVersion)
      )
    )
  return version ? { agent, version } : null
}

// The agents of one account and their current configuration, the agent rows
// locked in one statement so two schedulers take turns. An agent another
// scheduler holds, or one without a schedule, is left out.
export async function lockScheduledAgents(
  scope: AccountScope,
  agentIds: string[]
) {
  if (agentIds.length === 0) return []
  const held = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        inArray(agents.id, agentIds)
      )
    )
    .for("update", { skipLocked: true })
  if (held.length === 0) return []
  const versions = await scope.tx
    .select()
    .from(agentVersions)
    .where(
      inArray(
        agentVersions.agentId,
        held.map((a) => a.id)
      )
    )
  return held.flatMap((agent) => {
    const version = versions.find(
      (v) =>
        v.agentId === agent.id &&
        v.version === agent.currentVersion
    )
    return version ? [{ agent, version }] : []
  })
}

// The run that answers a due time, queued or skipped
// with its reason. Null when the due time already has its run.
export async function createScheduledRun(
  scope: AccountScope,
  input: {
    agentId: string
    agentVersion: number
    dueAt: Date
    permissionSnapshot: string[]
    skipReason: string | null
  },
  now: Date
) {
  const [row] = await scope.tx
    .insert(runs)
    .values({
      accountId: scope.accountId,
      agentId: input.agentId,
      agentVersion: input.agentVersion,
      dueAt: input.dueAt,
      permissionSnapshot: input.permissionSnapshot,
      queuedAt: now,
      ...(input.skipReason
        ? {
            status: "skipped" as const,
            skipReason: input.skipReason,
            endedAt: now,
          }
        : {}),
    })
    .onConflictDoNothing()
    .returning()
  return row ?? null
}

// Every agent whose stored next due time has come, found through the index.
export async function listDueAgents(
  scope: SystemScope,
  now: Date
) {
  return scope.tx
    .select({
      accountId: agents.accountId,
      agentId: agents.id,
    })
    .from(agents)
    .where(lte(agents.nextDueAt, now))
}

// Moves the cursor to the last answered due time (when there was one) and
// stores the agent's next due time (null when none is left).
export async function setScheduleCursor(
  scope: AccountScope,
  agentId: string,
  cursor: Date | null,
  nextDue: Date | null
) {
  await scope.tx
    .update(agents)
    .set(
      cursor
        ? { scheduleCursor: cursor, nextDueAt: nextDue }
        : { nextDueAt: nextDue }
    )
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.id, agentId)
      )
    )
}

// The due times of an agent that have a run, within a window.
export async function listDueTimesWithRuns(
  scope: AccountScope,
  agentId: string,
  from: Date,
  to: Date
) {
  const rows = await scope.tx
    .select({ dueAt: runs.dueAt })
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.agentId, agentId),
        gt(runs.dueAt, from),
        lte(runs.dueAt, to)
      )
    )
  return rows.map((r) => r.dueAt!.getTime())
}

// A queued or running run becomes cancelled; one already finished
// stays as it is. Null when there is no such run to cancel.
export async function cancelOpenRun(
  scope: AccountScope,
  runId: string,
  now: Date
) {
  const [row] = await scope.tx
    .update(runs)
    .set({
      status: "cancelled",
      endedAt: now,
    })
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.id, runId),
        inArray(runs.status, ["queued", "running"])
      )
    )
    .returning()
  return row ?? null
}

// The account's runs, newest first, optionally of one agent or
// status, a page after `before`.
export async function listRuns(
  scope: AccountScope,
  filter: {
    agentId?: string
    status?: RunRow["status"]
    before?: Date
    limit: number
  }
) {
  return scope.tx
    .select()
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        agentRun,
        filter.agentId
          ? eq(runs.agentId, filter.agentId)
          : undefined,
        filter.status
          ? eq(runs.status, filter.status)
          : undefined,
        filter.before
          ? lt(runs.queuedAt, filter.before)
          : undefined
      )
    )
    .orderBy(desc(runs.queuedAt), desc(runs.id))
    .limit(filter.limit)
}
