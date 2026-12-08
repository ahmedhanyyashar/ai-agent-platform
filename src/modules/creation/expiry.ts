import { parameters } from "@/lib/config"
import {
  deleteExpiredSessions,
  withAccount,
  type Database,
} from "@/lib/data-access"

// Removes the account's unsaved sessions older than their retention.
// Reading a session applies the same limit; the purge sweeps every
// account.
export function expireSessions(
  db: Database,
  accountId: string,
  now = new Date()
) {
  return withAccount(db, accountId, (scope) =>
    deleteExpiredSessions(
      scope,
      parameters.unsavedSessionRetentionDays,
      now
    )
  )
}
