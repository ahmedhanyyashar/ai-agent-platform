// The faithfulness check of the briefing faithfulness requirement: every statement of a briefing must be
// traceable to the run records it cites. A statement is traced when it has
// a known form, cites at least one run of the record set, and every claim
// in its text agrees with the cited records.

export type RunRecord = {
  id: string
  agentName: string
  status: string
  explanation: string | null
  // whether the run lies in the briefing window
  inWindow: boolean
}

export type Statement = { text: string; runIds: string[] }

export type Trace = {
  traced: boolean
  problem?: string
}

const words = new Map([["One", 1]])

export function traceStatement(
  statement: Statement,
  records: RunRecord[],
  windowHours: number
): Trace {
  const byId = new Map(records.map((r) => [r.id, r]))
  const cited: RunRecord[] = []
  for (const id of statement.runIds) {
    const record = byId.get(id)
    if (!record)
      return {
        traced: false,
        problem: `run ${id} is not a record`,
      }
    cited.push(record)
  }
  const no = `No agent ran in the last ${windowHours} hours.`
  const count = new RegExp(
    `^(One|\\d+) agents? ran in the last ${windowHours} hours\\.$`
  ).exec(statement.text)

  if (statement.text === no) {
    return statement.runIds.length === 0 &&
      !records.some(
        (r) => r.inWindow && r.status !== "skipped"
      )
      ? { traced: true }
      : {
          traced: false,
          problem: "records exist in the window",
        }
  }
  if (count) {
    const claimed = words.get(count[1]) ?? Number(count[1])
    // A skipped run did no work: it is never an agent that ran.
    const inWindow = records.filter(
      (r) => r.inWindow && r.status !== "skipped"
    )
    if (
      cited.length === 0 ||
      cited.some(
        (r) => !r.inWindow || r.status === "skipped"
      ) ||
      new Set(statement.runIds).size !== inWindow.length
    ) {
      return {
        traced: false,
        problem:
          "cited runs are not the runs of the window",
      }
    }
    const agents = new Set(cited.map((r) => r.agentName))
      .size
    return agents === claimed
      ? { traced: true }
      : {
          traced: false,
          problem: `states ${claimed} agents, records show ${agents}`,
        }
  }

  const skippedLine = new RegExp(
    `^Skipped in the last ${windowHours} hours: (.+)\\.$`
  ).exec(statement.text)
  if (skippedLine) {
    const inWindow = records.filter(
      (r) => r.inWindow && r.status === "skipped"
    )
    if (
      cited.length === 0 ||
      cited.some(
        (r) => !r.inWindow || r.status !== "skipped"
      ) ||
      new Set(statement.runIds).size !== inWindow.length
    ) {
      return {
        traced: false,
        problem:
          "cited runs are not the skipped runs of the window",
      }
    }
    const names = [
      ...new Set(cited.map((r) => r.agentName)),
    ].join(", ")
    return names === skippedLine[1]
      ? { traced: true }
      : {
          traced: false,
          problem: "agent names differ from the records",
        }
  }

  const failed = /^(.+) failed: ([\s\S]+)$/.exec(
    statement.text
  )
  if (failed) {
    const [record] = cited
    if (cited.length !== 1 || record.status !== "failed") {
      return {
        traced: false,
        problem: "cites no single failed run",
      }
    }
    if (!record.inWindow) {
      return {
        traced: false,
        problem: "run is outside the window",
      }
    }
    if (record.agentName !== failed[1]) {
      return {
        traced: false,
        problem: "agent name differs from the record",
      }
    }
    return failed[2] ===
      (record.explanation ?? "no reason recorded")
      ? { traced: true }
      : {
          traced: false,
          problem: "reason differs from the record",
        }
  }
  return {
    traced: false,
    problem: "statement has no known form",
  }
}

export function traceBriefing(
  briefing: Statement[],
  records: RunRecord[],
  windowHours: number
) {
  const results = briefing.map((statement) => ({
    statement,
    ...traceStatement(statement, records, windowHours),
  }))
  return {
    results,
    traced: results.filter((r) => r.traced).length,
    total: results.length,
  }
}
