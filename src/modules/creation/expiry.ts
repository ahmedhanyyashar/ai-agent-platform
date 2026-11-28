import { parameters } from "@/lib/config"
import {
  deleteExpiredSessions,
  withAccount,
  type Database,
} from "@/lib/data-access"

// BR-29, FR-17: removes the account's unsaved sessions older than P-4 days.
// Reading a session applies the same limit; the purge (SL-29) sweeps every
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
