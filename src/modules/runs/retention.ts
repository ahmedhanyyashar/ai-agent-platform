import { parameters } from "@/lib/config"
import {
  purgeExpiredRuns,
  purgeExpiredSessions,
  purgeExpiredSignIns,
  withSystem,
  type Database,
} from "@/lib/data-access"

const day = 24 * 3_600_000

// Removes what is past its retention as of `now`: runs
// with their events and results and chat messages after the run retention, unsaved
// creation sessions after their retention; and sessions that can no
// longer sign in (revoked, past the idle or absolute limit, operator ones past their lifetime) and
// sign-in limit rows past their window. Repeatable, and bounded per statement; a
// pass at least every purge-delay interval keeps removal within the purge delay.
export async function purgeExpired(
  db: Database,
  now = new Date()
) {
  const ago = (ms: number) => new Date(now.getTime() - ms)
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
    signIn: await purgeExpiredSignIns(scope, {
      idleBefore: ago(parameters.sessionIdleDays * day),
      createdBefore: ago(
        parameters.sessionAbsoluteDays * day
      ),
      operatorBefore: ago(
        parameters.operatorSessionHours * 3_600_000
      ),
      limitBefore: ago(
        parameters.signInWindowMinutes * 60_000
      ),
    }),
  }))
}
