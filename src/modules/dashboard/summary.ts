import { z } from "zod"

import { parameters } from "@/lib/config"
import {
  parseStoredSchedule,
  resultSection,
} from "@/lib/contracts"
import {
  finishedRunsSince,
  getAccountTimezone,
  latestResults,
  listAgentRows,
  newestRunPerAgent,
  runCountsSince,
  scheduledAgents,
  withAccount,
  type Database,
} from "@/lib/data-access"
import { dueTimes } from "@/lib/schedule"
import { missingApps } from "@/modules/agents"

export type AttentionItem =
  | {
      kind: "failed"
      agentId: string
      agentName: string
      runId: string
      message: string
    }
  | {
      kind: "needs_connection"
      agentId: string
      agentName: string
      apps: string[]
    }

// A sentence of the briefing and the runs it states.
export type BriefingLine = {
  text: string
  runIds: string[]
}

const hours = 3_600_000

// The dashboard of one account. Every figure
// and sentence is computed from run records; none is generated.
export function summaryFor(
  db: Database,
  accountId: string,
  now = new Date()
) {
  return withAccount(db, accountId, async (scope) => {
    const agentRows = await listAgentRows(scope)

    const attention: AttentionItem[] = []
    for (const agent of agentRows) {
      const apps = await missingApps(
        scope,
        agent.id,
        agent.currentVersion
      )
      if (apps.length > 0) {
        attention.push({
          kind: "needs_connection",
          agentId: agent.id,
          agentName: agent.name,
          apps,
        })
      }
    }
    const window = new Date(
      now.getTime() -
        parameters.dashboardStatusWindowDays * 24 * hours
    )
    for (const row of (await newestRunPerAgent(scope))
      .rows) {
      if (
        row.status === "failed" &&
        row.ended_at &&
        new Date(row.ended_at) >= window
      ) {
        attention.push({
          kind: "failed",
          agentId: row.agent_id,
          agentName: row.agent_name,
          runId: row.run_id,
          message:
            row.failure_explanation ?? "The run failed.",
        })
      }
    }

    const byStatus = await runCountsSince(scope, window)
    const scheduled = await scheduledAgents(scope)
    const timezone = await getAccountTimezone(scope)
    const upcoming = scheduled
      .flatMap((a) => {
        const due = dueTimes(
          parseStoredSchedule(a.schedule),
          timezone,
          now,
          1
        )[0]
        return due
          ? [
              {
                agentId: a.agentId,
                agentName: a.name,
                dueAt: due.toISOString(),
                blocked: attention.some(
                  (i) =>
                    i.kind === "needs_connection" &&
                    i.agentId === a.agentId
                ),
              },
            ]
          : []
      })
      .sort((x, y) => x.dueAt.localeCompare(y.dueAt))
      .slice(0, parameters.dashboardUpcomingRunsShown)

    const recent = await finishedRunsSince(
      scope,
      new Date(
        now.getTime() -
          parameters.briefingWindowHours * hours
      )
    )
    const briefing: BriefingLine[] = []
    const of = (status: string) =>
      recent.filter((r) => r.status === status)
    // A skipped run did no work, so it is not an agent that ran.
    const worked = recent.filter(
      (r) => r.status !== "skipped"
    )
    const ran = new Set(worked.map((r) => r.agentId)).size
    briefing.push({
      text:
        ran === 0
          ? `No agent ran in the last ${parameters.briefingWindowHours} hours.`
          : `${ran === 1 ? "One agent" : `${ran} agents`} ran in the last ${parameters.briefingWindowHours} hours.`,
      runIds: worked.map((r) => r.id),
    })
    const skipped = of("skipped")
    if (skipped.length > 0) {
      const names = [
        ...new Set(skipped.map((r) => r.agentName)),
      ]
      briefing.push({
        text: `Skipped in the last ${parameters.briefingWindowHours} hours: ${names.join(", ")}.`,
        runIds: skipped.map((r) => r.id),
      })
    }
    for (const r of of("failed")) {
      briefing.push({
        text: `${r.agentName} failed: ${r.explanation ?? "no reason recorded"}`,
        runIds: [r.id],
      })
    }

    return {
      hasAgents: agentRows.length > 0,
      attention,
      counts: {
        completed: byStatus.completed ?? 0,
        failed: byStatus.failed ?? 0,
        running: byStatus.running ?? 0,
        skipped: byStatus.skipped ?? 0,
        windowDays: parameters.dashboardStatusWindowDays,
        scheduledAgents: scheduled.length,
      },
      briefing,
      latestResults: (
        await latestResults(
          scope,
          parameters.dashboardLatestResultsShown
        )
      ).map((r) => ({
        runId: r.runId,
        agentId: r.agentId,
        agentName: r.agentName,
        sections:
          z.array(resultSection).safeParse(r.sections)
            .data ?? [],
        at: r.createdAt.toISOString(),
      })),
      upcoming,
    }
  })
}
