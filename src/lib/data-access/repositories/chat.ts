import { and, asc, desc, eq } from "drizzle-orm"

import type { AccountScope } from "../context"
import {
  chatMessages,
  chatThreads,
  results,
  runEvents,
  runs,
} from "../tables"
import { getAgent } from "./agents"
import { agentRun } from "./runs"

// FR-57: the thread of an agent, created when it has none. Null when the
// agent is not the account's.
export async function ensureThread(
  scope: AccountScope,
  agentId: string
) {
  if (!(await getAgent(scope, agentId))) return null
  await scope.tx
    .insert(chatThreads)
    .values({ accountId: scope.accountId, agentId })
    .onConflictDoNothing()
  const [thread] = await scope.tx
    .select()
    .from(chatThreads)
    .where(
      and(
        eq(chatThreads.accountId, scope.accountId),
        eq(chatThreads.agentId, agentId)
      )
    )
  return thread
}

export async function addMessage(
  scope: AccountScope,
  threadId: string,
  role: "user" | "agent",
  content: string
) {
  const [row] = await scope.tx
    .insert(chatMessages)
    .values({
      accountId: scope.accountId,
      threadId,
      role,
      content,
    })
    .returning()
  return row
}

export function listMessages(
  scope: AccountScope,
  threadId: string
) {
  return scope.tx
    .select()
    .from(chatMessages)
    .where(
      and(
        eq(chatMessages.accountId, scope.accountId),
        eq(chatMessages.threadId, threadId)
      )
    )
    .orderBy(
      asc(chatMessages.createdAt),
      asc(chatMessages.id)
    )
}

// FR-60: the newest finished run of the agent as recorded: its status,
// failure, events and result.
export async function latestRunRecord(
  scope: AccountScope,
  agentId: string
) {
  const [run] = await scope.tx
    .select()
    .from(runs)
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        eq(runs.agentId, agentId),
        agentRun
      )
    )
    .orderBy(desc(runs.queuedAt))
    .limit(1)
  if (!run) return null
  const events = await scope.tx
    .select({
      step: runEvents.step,
      outcome: runEvents.outcome,
    })
    .from(runEvents)
    .where(eq(runEvents.runId, run.id))
    .orderBy(asc(runEvents.sequence))
  const [result] = await scope.tx
    .select({ sections: results.sections })
    .from(results)
    .where(eq(results.runId, run.id))
  return { run, events, result: result ?? null }
}
