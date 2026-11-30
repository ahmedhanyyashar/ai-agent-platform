import { parameters } from "@/lib/config"
import { parseStoredSchedule } from "@/lib/contracts"
import {
  createScheduledRun,
  getAccountTimezone,
  listDueTimesWithRuns,
  listScheduledAgents,
  lockAccount,
  lockScheduledAgent,
  setScheduleCursor,
  withAccount,
  withSystem,
  type Database,
} from "@/lib/data-access"
import { enqueueRun } from "@/lib/jobs"
import { dueTimes } from "@/lib/schedule"

import { failedCondition, type Condition } from "../guards"
import { permissionSnapshot } from "../queue"

// the most due times one agent answers in one tick
const batch = 50

const skipReasons: Record<Condition, string> = {
  suspended: "suspended",
  deleting: "deleting",
  paused: "paused",
  needs_connection: "needs_connection",
  run_in_progress: "run_in_progress",
  quota: "over_quota",
  run_cap: "run_cap_reached",
}

// FR-35, FR-36, FR-37: answers every due time that has passed since the
// last tick: a queued run, or a skipped run with its reason; a due time
// older than the missed-run window is recorded missed and never run later.
// Each agent is decided in its own transaction with its row locked and one
// run per due time, so two schedulers create no duplicate. Returns the
// number of due times answered.
export async function tick(
  db: Database,
  now = new Date(),
  options: { dailyRunCap?: number | null } = {}
) {
  const agents = await withSystem(db, "worker", (scope) =>
    listScheduledAgents(scope)
  )
  let answered = 0
  for (const { accountId, agentId } of agents) {
    answered += await withAccount(
      db,
      accountId,
      async (scope) => {
        // one decision of the account at a time keeps the quota exact
        await lockAccount(scope)
        const held = await lockScheduledAgent(
          scope,
          agentId
        )
        if (!held) return 0
        const { agent, version } = held
        const timezone = await getAccountTimezone(scope)
        const after = new Date(
          Math.max(
            agent.scheduleCursor?.getTime() ?? 0,
            version.createdAt.getTime()
          )
        )
        const due = dueTimes(
          parseStoredSchedule(version.schedule),
          timezone,
          after,
          batch
        ).filter((t) => t <= now)
        for (const dueAt of due) {
          const missed =
            now.getTime() - dueAt.getTime() >
            parameters.missedRunWindowMinutes * 60_000
          const checked = missed
            ? null
            : await failedCondition(
                scope,
                agent.id,
                now,
                options.dailyRunCap
              )
          const skipReason = missed
            ? "missed"
            : checked?.condition
              ? skipReasons[checked.condition]
              : null
          const run = await createScheduledRun(
            scope,
            {
              agentId: agent.id,
              agentVersion: agent.currentVersion,
              dueAt,
              permissionSnapshot: skipReason
                ? []
                : await permissionSnapshot(scope, agent),
              skipReason,
            },
            now
          )
          if (run?.status === "queued")
            await enqueueRun(db, scope.tx, run.id)
        }
        if (due.length > 0) {
          await setScheduleCursor(
            scope,
            agent.id,
            due[due.length - 1]
          )
        }
        return due.length
      }
    )
  }
  return answered
}

export type Gap = { agentId: string; dueAt: string }

// NFR-5: the daily reconciliation. Every due time of a schedule in the
// last `hours` that is older than the missed-run window must have a run or
// a recorded skip; the gaps are the ones that do not.
// ponytail: compares against the current schedule only, so a schedule
// edited inside the window can show gaps; SL-17 refines it with versions.
export async function reconcile(
  db: Database,
  now = new Date(),
  hours = 24
) {
  const agents = await withSystem(db, "worker", (scope) =>
    listScheduledAgents(scope)
  )
  const from = new Date(now.getTime() - hours * 3_600_000)
  const settled = new Date(
    now.getTime() -
      parameters.missedRunWindowMinutes * 60_000
  )
  const gaps: Gap[] = []
  let expected = 0
  for (const { accountId, agentId } of agents) {
    await withAccount(db, accountId, async (scope) => {
      const held = await lockScheduledAgent(scope, agentId)
      if (!held) return
      const start = new Date(
        Math.max(
          from.getTime(),
          held.version.createdAt.getTime()
        )
      )
      const timezone = await getAccountTimezone(scope)
      const due = dueTimes(
        parseStoredSchedule(held.version.schedule),
        timezone,
        start,
        batch
      ).filter((t) => t <= settled)
      const have = new Set(
        await listDueTimesWithRuns(
          scope,
          agentId,
          start,
          settled
        )
      )
      expected += due.length
      for (const t of due) {
        if (!have.has(t.getTime())) {
          gaps.push({ agentId, dueAt: t.toISOString() })
        }
      }
    })
  }
  return { expected, gaps }
}
