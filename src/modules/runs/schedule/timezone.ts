import { eq } from "drizzle-orm"

import { parseStoredSchedule } from "@/lib/contracts"
import {
  accounts,
  getAgentVersion,
  listAgentRows,
  saveAgentVersion,
  withAccount,
  type Database,
} from "@/lib/data-access"
import { dueTimes, isValidTimezone } from "@/lib/schedule"

export type TimezoneResult =
  | { ok: true; nextDue: Record<string, string | null> }
  | { ok: false; reason: "invalid" }

// FR-6, BR-14: changes the account's timezone and moves every schedule the
// account owns to it as a new configuration version, so the next due time is
// the next occurrence of the same local time in the new zone. The scheduler
// counts from the new version, so nothing in between is made up.
export function changeTimezone(
  db: Database,
  accountId: string,
  timezone: string,
  now = new Date()
): Promise<TimezoneResult> {
  if (!isValidTimezone(timezone)) {
    return Promise.resolve({ ok: false, reason: "invalid" })
  }
  return withAccount(db, accountId, async (scope) => {
    await scope.tx
      .update(accounts)
      .set({ timezone })
      .where(eq(accounts.id, accountId))
    const nextDue: Record<string, string | null> = {}
    for (const agent of await listAgentRows(scope)) {
      const current = await getAgentVersion(
        scope,
        agent.id,
        agent.currentVersion
      )
      if (!current) continue
      const old = parseStoredSchedule(current.schedule)
      if (old.kind === "manual") continue
      const moved = { ...old, timezone }
      await saveAgentVersion(scope, agent.id, {
        name: current.name,
        image: current.image,
        description: current.description,
        objective: current.objective,
        instructions: current.instructions,
        outputFormat: current.outputFormat,
        skills: current.skills,
        schedule: moved,
      })
      nextDue[agent.id] =
        dueTimes(
          moved,
          timezone,
          now,
          1
        )[0]?.toISOString() ?? null
    }
    return { ok: true, nextDue } as const
  })
}
