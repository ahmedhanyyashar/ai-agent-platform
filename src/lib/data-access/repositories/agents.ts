import { and, eq, inArray, sql } from "drizzle-orm"

import type { AccountScope } from "../context"
import {
  agents,
  agentVersions,
  chatMessages,
  chatThreads,
  notifications,
  results,
  runEvents,
  runs,
} from "../tables"

export async function ensureAgent(
  scope: AccountScope,
  input: { id: string; name: string }
) {
  await scope.tx
    .insert(agents)
    .values({ ...input, accountId: scope.accountId })
    .onConflictDoNothing()
}

export async function getAgent(
  scope: AccountScope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.id, id)
      )
    )
  return row ?? null
}

// The account's first agent, created when it has none. The agent module
// replaces this with the account's own agents.
export async function ensureFirstAgent(
  scope: AccountScope,
  name: string
) {
  const [existing] = await scope.tx
    .select()
    .from(agents)
    .where(eq(agents.accountId, scope.accountId))
    .limit(1)
  if (existing) return existing
  const [created] = await scope.tx
    .insert(agents)
    .values({ accountId: scope.accountId, name })
    .returning()
  return created
}

// Pausing cancels the agent's queued runs and leaves a
// running one alone; resuming moves the schedule cursor to `now`, so no due
// time of the paused period is made up. False when the agent
// is not the account's.
export async function setAgentStatus(
  scope: AccountScope,
  agentId: string,
  status: "active" | "paused",
  now: Date
) {
  const [row] = await scope.tx
    .update(agents)
    .set(
      status === "paused"
        ? { status }
        : {
            status,
            scheduleCursor: now,
            // a hint from before the next due time; the scheduler's next
            // look at the agent stores the exact one
            nextDueAt: sql`case when ${agents.nextDueAt} is null then null else ${now.toISOString()}::timestamptz end`,
          }
    )
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.id, agentId)
      )
    )
    .returning({ id: agents.id })
  if (!row) return false
  if (status === "paused") {
    await scope.tx
      .update(runs)
      .set({ status: "cancelled", endedAt: now })
      .where(
        and(
          eq(runs.agentId, agentId),
          eq(runs.status, "queued")
        )
      )
  }
  return true
}

// Removes the agent with its versions, runs, events and
// results. A run in progress goes with it; its worker's later writes find
// nothing. False when the agent is not the account's.
export async function deleteAgentData(
  scope: AccountScope,
  agentId: string
) {
  if (!(await getAgent(scope, agentId))) return false
  const ids = (
    await scope.tx
      .select({ id: runs.id })
      .from(runs)
      .where(eq(runs.agentId, agentId))
  ).map((r) => r.id)
  if (ids.length > 0) {
    await scope.tx
      .delete(results)
      .where(inArray(results.runId, ids))
    await scope.tx
      .delete(runEvents)
      .where(inArray(runEvents.runId, ids))
    await scope.tx
      .delete(runs)
      .where(eq(runs.agentId, agentId))
  }
  const threads = (
    await scope.tx
      .select({ id: chatThreads.id })
      .from(chatThreads)
      .where(eq(chatThreads.agentId, agentId))
  ).map((t) => t.id)
  if (threads.length > 0) {
    await scope.tx
      .delete(chatMessages)
      .where(inArray(chatMessages.threadId, threads))
    await scope.tx
      .delete(chatThreads)
      .where(eq(chatThreads.agentId, agentId))
  }
  await scope.tx
    .delete(notifications)
    .where(eq(notifications.agentId, agentId))
  await scope.tx
    .delete(agentVersions)
    .where(eq(agentVersions.agentId, agentId))
  await scope.tx
    .delete(agents)
    .where(eq(agents.id, agentId))
  return true
}
