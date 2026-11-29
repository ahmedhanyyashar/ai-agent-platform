import {
  connectionIdsOf,
  listDeletingAccounts,
  markDeletionRequested,
  purgeAccountRows,
  withAccount,
  withSystem,
  type Database,
} from "@/lib/data-access"
import type { Vault } from "@/lib/secrets"

import { revokeSessions } from "./sessions"

// FR-7, FR-87: confirmed deletion ends the sessions, cancels queued and
// running runs, and from then on no run starts (the guards treat the account
// as unavailable). The data goes in `purgeDeleted`. False when deletion was
// already requested.
export async function requestDeletion(
  db: Database,
  accountId: string,
  now = new Date()
) {
  const requested = await withAccount(
    db,
    accountId,
    (scope) => markDeletionRequested(scope, now)
  )
  await revokeSessions(db, accountId)
  return requested
}

// BR-24: removes every account whose deletion was requested: its
// connection credentials first, then all its rows in one transaction, so an
// interrupted pass leaves the account still listed and the next pass
// completes it. Returns the number of accounts removed.
export async function purgeDeleted(
  db: Database,
  vault: Vault
) {
  const ids = await withSystem(
    db,
    "purger",
    listDeletingAccounts
  )
  for (const id of ids) {
    await withSystem(db, "purger", async (scope) => {
      for (const connection of await connectionIdsOf(
        scope,
        id
      )) {
        await vault.destroy(connection)
      }
      await purgeAccountRows(scope, id)
    })
  }
  return ids.length
}
