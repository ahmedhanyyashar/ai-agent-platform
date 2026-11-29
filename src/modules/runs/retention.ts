import { parameters } from "@/lib/config"
import {
  purgeExpiredRuns,
  purgeExpiredSessions,
  withSystem,
  type Database,
} from "@/lib/data-access"

const day = 24 * 3_600_000

// BR-20, BR-29, NFR-17: removes what is past its retention as of `now`: runs
// with their events and results and chat messages after P-5 days, unsaved
// creation sessions after P-4 days. Repeatable, and bounded per statement; a
// pass at least every P-14 hours keeps removal within the purge delay.
export async function purgeExpired(
  db: Database,
  now = new Date()
) {
  return withSystem(db, "retention", async (scope) => ({
    ...(await purgeExpiredRuns(
      scope,
      new Date(
        now.getTime() -
          parameters.runHistoryRetentionDays * day
      )
    )),
    sessions: await purgeExpiredSessions(
      scope,
      new Date(
        now.getTime() -
          parameters.unsavedSessionRetentionDays * day
      )
    ),
  }))
}
