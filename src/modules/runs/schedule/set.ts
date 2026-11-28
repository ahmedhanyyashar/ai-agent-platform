import {
  parseStoredSchedule,
  type Schedule,
} from "@/lib/contracts"
import {
  getAccountTimezone,
  getAgentVersion,
  listAgentRows,
  saveAgentVersion,
  withAccount,
  type Database,
} from "@/lib/data-access"
import {
  dueTimes,
  validateSchedule,
  type Problem,
} from "@/lib/schedule"

export type SetResult =
  | { ok: true; version: number; nextDue: string | null }
  | { ok: false; reason: "invalid"; problems: Problem[] }
  | { ok: false; reason: "not_found" }

// FR-33, FR-34, FR-39: sets the schedule of an agent as a new configuration
// version (FR-20), with the account's timezone, and returns the next due
// time. A manual schedule clears it.
export function setSchedule(
  db: Database,
  accountId: string,
  agentId: string,
  input: unknown,
  now = new Date()
): Promise<SetResult> {
  return withAccount(db, accountId, async (scope) => {
    const timezone = await getAccountTimezone(scope)
    const checked = validateSchedule(input, timezone, now)
    if (!checked.ok) {
      return {
        ok: false,
        reason: "invalid",
        problems: checked.problems,
      } as const
    }
    const agent = (await listAgentRows(scope)).find(
      (a) => a.id === agentId
    )
    const current = agent
      ? await getAgentVersion(
          scope,
          agent.id,
          agent.currentVersion
        )
      : null
    if (!agent || !current)
      return { ok: false, reason: "not_found" } as const
    const saved = await saveAgentVersion(scope, agent.id, {
      name: current.name,
      image: current.image,
      description: current.description,
      objective: current.objective,
      instructions: current.instructions,
      outputFormat: current.outputFormat,
      skills: current.skills,
      schedule: checked.schedule,
    })
    if (!saved)
      return { ok: false, reason: "not_found" } as const
    const stored = parseStoredSchedule(
      (await getAgentVersion(
        scope,
        agent.id,
        saved.version
      ))!.schedule
    )
    return {
      ok: true,
      version: saved.version,
      nextDue:
        dueTimes(
          stored,
          timezone,
          now,
          1
        )[0]?.toISOString() ?? null,
    } as const
  })
}

// CR-14: the next due times of a schedule before it is saved.
export function previewDueTimes(
  db: Database,
  accountId: string,
  input: unknown,
  now = new Date(),
  count = 5
) {
  return withAccount(db, accountId, async (scope) => {
    const timezone = await getAccountTimezone(scope)
    const checked = validateSchedule(input, timezone, now)
    if (!checked.ok) return checked
    const schedule: Schedule = checked.schedule
    return {
      ok: true as const,
      timezone:
        ("timezone" in schedule && schedule.timezone) ||
        timezone,
      times: dueTimes(schedule, timezone, now, count).map(
        (t) => t.toISOString()
      ),
    }
  })
}
