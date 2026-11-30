import { and, count, desc, eq, gte, sql } from "drizzle-orm"

import type { AccountScope } from "../context"
import {
  agents,
  agentVersions,
  results,
  runs,
} from "../tables"
import { agentRun, hasSchedule } from "./runs"

// FR-62: runs of the account queued since a time, by status.
export async function runCountsSince(
  scope: AccountScope,
  since: Date
) {
  const rows = await scope.tx
    .select({ status: runs.status, n: count() })
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        agentRun,
        gte(runs.queuedAt, since)
      )
    )
    .groupBy(runs.status)
  return Object.fromEntries(
    rows.map((r) => [r.status, r.n])
  )
}

// FR-64: the latest results with the agent they came from.
export function latestResults(
  scope: AccountScope,
  limit: number
) {
  return scope.tx
    .select({
      runId: results.runId,
      agentId: runs.agentId,
      agentName: agents.name,
      sections: results.sections,
      createdAt: results.createdAt,
    })
    .from(results)
    .innerJoin(runs, eq(runs.id, results.runId))
    .innerJoin(agents, eq(agents.id, runs.agentId))
    .where(eq(results.accountId, scope.accountId))
    .orderBy(desc(results.createdAt))
    .limit(limit)
}

// The newest run of each agent, for the attention items.
export function newestRunPerAgent(scope: AccountScope) {
  return scope.tx.execute<{
    agent_id: string
    agent_name: string
    run_id: string
    status: string
    failure_explanation: string | null
    ended_at: Date | null
  }>(sql`
    select distinct on (r.agent_id)
      r.agent_id, a.name as agent_name, r.id as run_id, r.status,
      r.failure_explanation, r.ended_at
    from runs r join agents a on a.id = r.agent_id
    where r.account_id = ${scope.accountId} and r.status <> 'skipped'
      and r.mode = 'run'
    order by r.agent_id, r.queued_at desc`)
}

// FR-62, FR-64: the active agents that have a schedule, with it.
export function scheduledAgents(scope: AccountScope) {
  return scope.tx
    .select({
      agentId: agents.id,
      name: agents.name,
      schedule: agentVersions.schedule,
    })
    .from(agents)
    .innerJoin(
      agentVersions,
      and(
        eq(agentVersions.agentId, agents.id),
        eq(agentVersions.version, agents.currentVersion)
      )
    )
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.status, "active"),
        hasSchedule()
      )
    )
}

// FR-63: runs since a time with their agent, for the briefing.
export function finishedRunsSince(
  scope: AccountScope,
  since: Date
) {
  return scope.tx
    .select({
      id: runs.id,
      status: runs.status,
      agentId: runs.agentId,
      agentName: agents.name,
      skipReason: runs.skipReason,
      explanation: runs.failureExplanation,
    })
    .from(runs)
    .innerJoin(agents, eq(agents.id, runs.agentId))
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        agentRun,
        gte(runs.queuedAt, since)
      )
    )
    .orderBy(desc(runs.queuedAt))
}
