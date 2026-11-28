import { and, count, eq, lt } from "drizzle-orm"

import type { AccountScope } from "../context"
import { agents, creationSessions } from "../tables"

export type SessionRow =
  typeof creationSessions.$inferSelect

export async function createCreationSession(
  scope: AccountScope,
  prompt: string
) {
  const [row] = await scope.tx
    .insert(creationSessions)
    .values({ accountId: scope.accountId, prompt })
    .returning()
  return row
}

// A session past its retention no longer exists (FR-17): reading it deletes
// it.
export async function getCreationSession(
  scope: AccountScope,
  id: string,
  retentionDays: number,
  now = new Date()
) {
  const [row] = await scope.tx
    .select()
    .from(creationSessions)
    .where(
      and(
        eq(creationSessions.id, id),
        eq(creationSessions.accountId, scope.accountId)
      )
    )
  if (!row) return null
  if (
    row.status !== "saved" &&
    now.getTime() - row.createdAt.getTime() >
      retentionDays * 24 * 60 * 60 * 1000
  ) {
    await deleteCreationSession(scope, id)
    return null
  }
  return row
}

export async function updateCreationSession(
  scope: AccountScope,
  id: string,
  patch: Partial<
    Pick<SessionRow, "steps" | "draft" | "status">
  >
) {
  const [row] = await scope.tx
    .update(creationSessions)
    .set({ ...patch, updatedAt: new Date() })
    .where(
      and(
        eq(creationSessions.id, id),
        eq(creationSessions.accountId, scope.accountId)
      )
    )
    .returning()
  return row ?? null
}

export async function deleteCreationSession(
  scope: AccountScope,
  id: string
) {
  await scope.tx
    .delete(creationSessions)
    .where(
      and(
        eq(creationSessions.id, id),
        eq(creationSessions.accountId, scope.accountId)
      )
    )
}

// BR-29: unsaved sessions older than the retention are removed.
export async function deleteExpiredSessions(
  scope: AccountScope,
  retentionDays: number,
  now = new Date()
) {
  await scope.tx
    .delete(creationSessions)
    .where(
      and(
        eq(creationSessions.accountId, scope.accountId),
        lt(
          creationSessions.createdAt,
          new Date(
            now.getTime() -
              retentionDays * 24 * 60 * 60 * 1000
          )
        )
      )
    )
}

export async function countAgents(scope: AccountScope) {
  const [row] = await scope.tx
    .select({ n: count() })
    .from(agents)
    .where(eq(agents.accountId, scope.accountId))
  return row.n
}
