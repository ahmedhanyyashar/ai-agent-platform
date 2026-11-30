import { parameters } from "@/lib/config"
import {
  purgeExpiredRuns,
  purgeExpiredSessions,
  purgeExpiredSignIns,
  withSystem,
  type Database,
} from "@/lib/data-access"

const day = 24 * 3_600_000

// BR-20, BR-29, NFR-17: removes what is past its retention as of `now`: runs
// with their events and results and chat messages after P-5 days, unsaved
// creation sessions after P-4 days; and, for NFR-4, sessions that can no
// longer sign in (revoked, past P-19 or P-20, operator ones past P-21) and
// sign-in limit rows past their P-27 window. Repeatable, and bounded per statement; a
// pass at least every P-14 hours keeps removal within the purge delay.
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
