import {
  and,
  count,
  desc,
  eq,
  gte,
  isNotNull,
  lt,
  ne,
  sql,
} from "drizzle-orm"

import type { Executor } from "../client"
import {
  accounts,
  agents,
  auditRecords,
  disabledApps,
  identities,
  operatorSessions,
  runs,
  supportCounts,
} from "../tables"

type Scope = { readonly tx: Executor }

// FR-95: operator sessions, found by the hash of the cookie's token.
export async function insertOperatorSession(
  scope: Scope,
  id: string,
  operator: string
) {
  await scope.tx
    .insert(operatorSessions)
    .values({ id, operator })
}

export async function findOperatorSession(
  scope: Scope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(operatorSessions)
    .where(eq(operatorSessions.id, id))
  return row ?? null
}

export async function deleteOperatorSession(
  scope: Scope,
  id: string
) {
  await scope.tx
    .delete(operatorSessions)
    .where(eq(operatorSessions.id, id))
}

// FR-72: the share of scheduled runs started within `onTimeSeconds` of their
// due time, failures by reason code and the queue depth, over a period.
export async function serviceCounts(
  scope: Scope,
  from: Date,
  to: Date,
  onTimeSeconds: number
) {
  const [timing] = await scope.tx
    .select({
      scheduled: count(),
      onTime:
        sql<number>`count(*) filter (where ${runs.startedAt} - ${runs.dueAt} <= make_interval(secs => ${onTimeSeconds}))`.mapWith(
          Number
        ),
    })
    .from(runs)
    .where(
      and(
        isNotNull(runs.dueAt),
        isNotNull(runs.startedAt),
        gte(runs.dueAt, from),
        lt(runs.dueAt, to)
      )
    )
  const failures = await scope.tx
    .select({ reason: runs.failureReason, n: count() })
    .from(runs)
    .where(
      and(
        eq(runs.status, "failed"),
        gte(runs.endedAt, from),
        lt(runs.endedAt, to)
      )
    )
    .groupBy(runs.failureReason)
  const [queue] = await scope.tx
    .select({ n: count() })
    .from(runs)
    .where(eq(runs.status, "queued"))
  return {
    scheduled: timing.scheduled,
    onTime: timing.onTime,
    failures: failures.map((f) => ({
      reason: f.reason ?? "unknown",
      count: f.n,
    })),
    queueDepth: queue.n,
  }
}

// FR-73: an account by id or by the address of one of its identities.
export async function findAccountIds(
  scope: Scope,
  query: string
) {
  const byId = /^[0-9a-f-]{36}$/i.test(query)
    ? await scope.tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(eq(accounts.id, query.toLowerCase()))
    : []
  const byAddress = await scope.tx
    .select({ id: identities.accountId })
    .from(identities)
    .where(
      eq(
        sql`lower(${identities.email})`,
        query.toLowerCase()
      )
    )
  return [
    ...new Set([...byId, ...byAddress].map((r) => r.id)),
  ]
}

// FR-73, BR-28: metadata of one account and its runs' status and failure
// reasons, never content.
export async function accountMetadata(
  scope: Scope,
  accountId: string
) {
  const [account] = await scope.tx
    .select({
      id: accounts.id,
      createdAt: accounts.createdAt,
      timezone: accounts.timezone,
      plan: accounts.plan,
      demo: accounts.demo,
      suspendedAt: accounts.suspendedAt,
      deletionRequestedAt: accounts.deletionRequestedAt,
    })
    .from(accounts)
    .where(eq(accounts.id, accountId))
  if (!account) return null
  const ids = await scope.tx
    .select({
      provider: identities.provider,
      email: identities.email,
    })
    .from(identities)
    .where(eq(identities.accountId, accountId))
  const [agentCount] = await scope.tx
    .select({ n: count() })
    .from(agents)
    .where(eq(agents.accountId, accountId))
  const byStatus = await scope.tx
    .select({ status: runs.status, n: count() })
    .from(runs)
    .where(eq(runs.accountId, accountId))
    .groupBy(runs.status)
  const recent = await scope.tx
    .select({
      id: runs.id,
      status: runs.status,
      dueAt: runs.dueAt,
      queuedAt: runs.queuedAt,
      startedAt: runs.startedAt,
      endedAt: runs.endedAt,
      failureReason: runs.failureReason,
      skipReason: runs.skipReason,
    })
    .from(runs)
    .where(
      and(
        eq(runs.accountId, accountId),
        ne(runs.status, "skipped")
      )
    )
    .orderBy(desc(runs.queuedAt))
    .limit(10)
  return {
    ...account,
    identities: ids,
    agents: agentCount.n,
    runsByStatus: Object.fromEntries(
      byStatus.map((r) => [r.status, r.n])
    ),
    recentRuns: recent,
  }
}

// FR-76: apps an operator disabled.
export function listDisabledApps(scope: Scope) {
  return scope.tx
    .select()
    .from(disabledApps)
    .orderBy(disabledApps.app)
}

export async function disableAppRow(
  scope: Scope,
  app: string,
  operator: string,
  reason: string
) {
  const [row] = await scope.tx
    .insert(disabledApps)
    .values({ app, operator, reason })
    .onConflictDoNothing()
    .returning({ app: disabledApps.app })
  return Boolean(row)
}

export async function enableAppRow(
  scope: Scope,
  app: string
) {
  const [row] = await scope.tx
    .delete(disabledApps)
    .where(eq(disabledApps.app, app))
    .returning({ app: disabledApps.app })
  return Boolean(row)
}

export async function insertSupportCount(
  scope: Scope,
  openItems: number,
  operator: string
) {
  await scope.tx
    .insert(supportCounts)
    .values({ openItems, operator })
}

// FR-92: the latest recorded count, or null when none was recorded.
export async function latestSupportCount(scope: Scope) {
  const [row] = await scope.tx
    .select()
    .from(supportCounts)
    .orderBy(desc(supportCounts.recordedAt))
    .limit(1)
  return row ?? null
}

// FR-75: the newest audit records, of one account when given.
export function recentAudit(
  scope: Scope,
  options: { accountId?: string; limit: number }
) {
  return scope.tx
    .select()
    .from(auditRecords)
    .where(
      options.accountId
        ? eq(auditRecords.accountId, options.accountId)
        : undefined
    )
    .orderBy(desc(auditRecords.at))
    .limit(options.limit)
}
