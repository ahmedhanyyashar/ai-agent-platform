import { and, count, desc, eq, isNull } from "drizzle-orm"

import type { AccountScope, SystemScope } from "../context"
import { agents, notifications } from "../tables"

// FR-66: a failed run notifies its account until the run is viewed.
export async function notifyRunFailed(
  scope: SystemScope,
  run: {
    id: string
    accountId: string
    agentId: string
    failureExplanation: string | null
  }
) {
  const [agent] = await scope.tx
    .select({ name: agents.name })
    .from(agents)
    .where(eq(agents.id, run.agentId))
  await scope.tx.insert(notifications).values({
    accountId: run.accountId,
    kind: "run_failed",
    runId: run.id,
    agentId: run.agentId,
    message:
      `A run of ${agent?.name ?? "an agent"} failed. ${run.failureExplanation ?? ""}`.trim(),
  })
}

// FR-28: a lost connection notifies its account until it is looked at.
export async function notifyConnectionLost(
  scope: SystemScope,
  accountId: string,
  app: string
) {
  await scope.tx.insert(notifications).values({
    accountId,
    kind: "connection_lost",
    app,
    message: `The connection to ${app} stopped working. Reconnect it so agents that use it can run.`,
  })
}

export function listNotifications(scope: AccountScope) {
  return scope.tx
    .select()
    .from(notifications)
    .where(eq(notifications.accountId, scope.accountId))
    .orderBy(desc(notifications.createdAt))
}

export async function countUnviewed(scope: AccountScope) {
  const [row] = await scope.tx
    .select({ n: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.accountId, scope.accountId),
        isNull(notifications.viewedAt)
      )
    )
  return row.n
}

// Opening an item, or the run it names, marks it viewed (PAT-14).
export async function markNotificationViewed(
  scope: AccountScope,
  where: { id: string } | { runId: string }
) {
  await scope.tx
    .update(notifications)
    .set({ viewedAt: new Date() })
    .where(
      and(
        eq(notifications.accountId, scope.accountId),
        isNull(notifications.viewedAt),
        "id" in where
          ? eq(notifications.id, where.id)
          : eq(notifications.runId, where.runId)
      )
    )
}
