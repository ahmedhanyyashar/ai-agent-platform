import {
  and,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
} from "drizzle-orm"

import type { AccountScope, SystemScope } from "../context"
import {
  accounts,
  agents,
  agentVersions,
  chatMessages,
  chatThreads,
  connections,
  creationSessions,
  identities,
  modelUsage,
  notifications,
  results,
  runEvents,
  runs,
  sessions,
} from "../tables"

// FR-87: records the request and cancels the account's queued and running
// runs. False when deletion was already requested.
export async function markDeletionRequested(
  scope: AccountScope,
  now: Date
) {
  const [row] = await scope.tx
    .update(accounts)
    .set({ deletionRequestedAt: now })
    .where(
      and(
        eq(accounts.id, scope.accountId),
        isNull(accounts.deletionRequestedAt)
      )
    )
    .returning({ id: accounts.id })
  if (!row) return false
  await scope.tx
    .update(runs)
    .set({
      status: "cancelled",
      endedAt: now,
      leaseOwner: null,
      leaseExpiresAt: null,
    })
    .where(
      and(
        eq(runs.accountId, scope.accountId),
        inArray(runs.status, ["queued", "running"])
      )
    )
  return true
}

// FR-7, FR-89: the accounts whose deletion is requested and not yet
// complete, and the demo accounts created before `demoCutoff`.
export async function listDeletingAccounts(
  scope: SystemScope,
  demoCutoff: Date
) {
  const rows = await scope.tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(
      or(
        isNotNull(accounts.deletionRequestedAt),
        and(
          eq(accounts.demo, true),
          lt(accounts.createdAt, demoCutoff)
        )
      )
    )
  return rows.map((r) => r.id)
}

export async function connectionIdsOf(
  scope: SystemScope,
  accountId: string
) {
  const rows = await scope.tx
    .select({ id: connections.id })
    .from(connections)
    .where(eq(connections.accountId, accountId))
  return rows.map((r) => r.id)
}

// BR-24: removes every row of the account, children first, and the account
// itself last. Safe to repeat.
export async function purgeAccountRows(
  scope: SystemScope,
  accountId: string
) {
  for (const table of [
    results,
    runEvents,
    chatMessages,
    chatThreads,
    runs,
    agentVersions,
    agents,
    connections,
    creationSessions,
    notifications,
    modelUsage,
    sessions,
    identities,
  ]) {
    await scope.tx
      .delete(table)
      .where(eq(table.accountId, accountId))
  }
  await scope.tx
    .delete(accounts)
    .where(eq(accounts.id, accountId))
}
