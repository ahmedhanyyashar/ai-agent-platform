import {
  cancelOpenRun,
  getRun,
  listAgentRows,
  listRuns,
  withAccount,
  type Database,
  type RunRow,
} from "@/lib/data-access"

export type RunListEntry = {
  id: string
  agentId: string
  agentName: string
  startCause: "manual" | "scheduled"
  status: RunRow["status"]
  agentVersion: number
  queuedAt: string
  startedAt: string | null
  endedAt: string | null
  // consecutive skips of one agent with the same reason are one entry
  skipReason: string | null
  count: number
  firstDueAt: string | null
  lastDueAt: string | null
}

const iso = (d: Date | null) => d?.toISOString() ?? null

// FR-49, FR-104: the account's runs newest first with a cursor for the next
// page; the entry of a group of skips carries the id of its newest run.
export function listRunEntries(
  db: Database,
  accountId: string,
  filter: {
    agentId?: string
    status?: RunRow["status"]
    before?: Date
    limit?: number
  } = {}
) {
  const limit = filter.limit ?? 50
  return withAccount(db, accountId, async (scope) => {
    const rows = await listRuns(scope, { ...filter, limit })
    const names = new Map(
      (await listAgentRows(scope)).map((a) => [
        a.id,
        a.name,
      ])
    )
    const entries: RunListEntry[] = []
    for (const row of rows) {
      const last = entries.at(-1)
      if (
        last &&
        row.status === "skipped" &&
        last.status === "skipped" &&
        last.agentId === row.agentId &&
        last.skipReason === row.skipReason
      ) {
        last.count++
        last.firstDueAt = iso(row.dueAt)
        continue
      }
      entries.push({
        id: row.id,
        agentId: row.agentId,
        agentName:
          names.get(row.agentId) ?? "Removed agent",
        startCause: row.dueAt ? "scheduled" : "manual",
        status: row.status,
        agentVersion: row.agentVersion,
        queuedAt: row.queuedAt.toISOString(),
        startedAt: iso(row.startedAt),
        endedAt: iso(row.endedAt),
        skipReason: row.skipReason,
        count: 1,
        firstDueAt: iso(row.dueAt),
        lastDueAt: iso(row.dueAt),
      })
    }
    return {
      entries,
      next:
        rows.length === limit
          ? rows[rows.length - 1].queuedAt.toISOString()
          : null,
    }
  })
}

// FR-48: false when no queued or running run of the account has this id.
export function cancelRun(
  db: Database,
  accountId: string,
  runId: string,
  now = new Date()
) {
  return withAccount(
    db,
    accountId,
    async (scope) =>
      (await cancelOpenRun(scope, runId, now)) !== null
  )
}

// SRF-9: who ran what and when, for the header of a run; null when the run is
// not the account's.
export function runHeader(
  db: Database,
  accountId: string,
  runId: string
) {
  return withAccount(db, accountId, async (scope) => {
    const run = await getRun(scope, runId)
    if (!run) return null
    const agent = (await listAgentRows(scope)).find(
      (a) => a.id === run.agentId
    )
    return {
      agentName: agent?.name ?? "Removed agent",
      startCause: run.dueAt
        ? ("scheduled" as const)
        : ("manual" as const),
      queuedAt: run.queuedAt,
    }
  })
}
