import {
  countUnviewed,
  listNotifications,
  markNotificationViewed,
  withAccount,
  type Database,
} from "@/lib/data-access"

// FR-28, FR-66: the notifications of an account, newest first, and how many
// are not yet viewed.
export function notificationsFor(
  db: Database,
  accountId: string
) {
  return withAccount(db, accountId, async (scope) => ({
    unviewed: await countUnviewed(scope),
    items: (await listNotifications(scope)).map((n) => ({
      id: n.id,
      kind: n.kind,
      runId: n.runId,
      agentId: n.agentId,
      app: n.app,
      message: n.message,
      createdAt: n.createdAt.toISOString(),
      viewed: n.viewedAt !== null,
    })),
  }))
}

export const unviewedCount = (
  db: Database,
  accountId: string
) =>
  withAccount(db, accountId, (scope) =>
    countUnviewed(scope)
  )

// PAT-14: opening a notification, or the run it names, marks it viewed.
export function markViewed(
  db: Database,
  accountId: string,
  where: { id: string } | { runId: string }
) {
  return withAccount(db, accountId, (scope) =>
    markNotificationViewed(scope, where)
  )
}
