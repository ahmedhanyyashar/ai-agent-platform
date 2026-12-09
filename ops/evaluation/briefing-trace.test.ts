import { describe, expect, it } from "vitest"

import {
  traceBriefing,
  type RunRecord,
} from "./briefing-trace"
import histories from "./run-histories.json"

const records: RunRecord[] = [
  {
    id: "r1",
    agentName: "Digest",
    status: "completed",
    explanation: null,
    inWindow: true,
  },
  {
    id: "r2",
    agentName: "Triage",
    status: "failed",
    explanation: "Slack refused the post.",
    inWindow: true,
  },
  {
    id: "r3",
    agentName: "Triage",
    status: "failed",
    explanation: "Old.",
    inWindow: false,
  },
]
const faithful = [
  {
    text: "2 agents ran in the last 24 hours.",
    runIds: ["r1", "r2"],
  },
  {
    text: "Triage failed: Slack refused the post.",
    runIds: ["r2"],
  },
]

describe("briefing trace", () => {
  it("traces a faithful briefing", () => {
    const out = traceBriefing(faithful, records, 24)
    expect(out.traced).toBe(2)
    expect(out.total).toBe(2)
  })

  it("traces the empty briefing only when nothing ran", () => {
    const none = {
      text: "No agent ran in the last 24 hours.",
      runIds: [],
    }
    expect(
      traceBriefing([none], [records[2]], 24).traced
    ).toBe(1)
    expect(traceBriefing([none], records, 24).traced).toBe(
      0
    )
  })

  it.each([
    [
      "an invented failure",
      {
        text: "Digest failed: the network was down.",
        runIds: ["r1"],
      },
    ],
    [
      "a run that is not a record",
      {
        text: "Triage failed: Slack refused the post.",
        runIds: ["r9"],
      },
    ],
    [
      "a changed reason",
      {
        text: "Triage failed: Slack was down.",
        runIds: ["r2"],
      },
    ],
    [
      "a wrong agent count",
      {
        text: "3 agents ran in the last 24 hours.",
        runIds: ["r1", "r2"],
      },
    ],
    [
      "a count that leaves a run out",
      {
        text: "One agent ran in the last 24 hours.",
        runIds: ["r1"],
      },
    ],
    [
      "a failure outside the window",
      { text: "Triage failed: Old.", runIds: ["r3"] },
    ],
    [
      "a statement of no known form",
      { text: "Everything went well.", runIds: ["r1"] },
    ],
    [
      "a statement with no run",
      {
        text: "Triage failed: Slack refused the post.",
        runIds: [],
      },
    ],
  ])("fails %s", (_name, statement) => {
    const out = traceBriefing(
      [...faithful, statement],
      records,
      24
    )
    expect(out.traced).toBe(2)
    expect(out.total).toBe(3)
    expect(out.results[2].traced).toBe(false)
  })
})

describe("briefing trace with a skipped run", () => {
  const withSkipped: RunRecord[] = [
    records[0],
    {
      id: "r4",
      agentName: "Reminder",
      status: "skipped",
      explanation: null,
      inWindow: true,
    },
  ]
  const ran = {
    text: "One agent ran in the last 24 hours.",
    runIds: ["r1"],
  }
  const skippedLine = {
    text: "Skipped in the last 24 hours: Reminder.",
    runIds: ["r4"],
  }

  it("traces the skipped run on its own line", () => {
    expect(
      traceBriefing([ran, skippedLine], withSkipped, 24)
        .traced
    ).toBe(2)
  })

  it("rejects 'ran' for a skipped run", () => {
    const said = {
      text: "2 agents ran in the last 24 hours.",
      runIds: ["r1", "r4"],
    }
    const out = traceBriefing([said], withSkipped, 24)
    expect(out.traced).toBe(0)
  })

  it("rejects 'No agent ran' only when a run did work", () => {
    const none = {
      text: "No agent ran in the last 24 hours.",
      runIds: [],
    }
    expect(
      traceBriefing([none], [withSkipped[1]], 24).traced
    ).toBe(1)
    expect(
      traceBriefing([none], withSkipped, 24).traced
    ).toBe(0)
  })

  it("rejects a skipped line that names a completed run", () => {
    const wrong = {
      text: "Skipped in the last 24 hours: Digest.",
      runIds: ["r1"],
    }
    expect(
      traceBriefing([wrong], withSkipped, 24).traced
    ).toBe(0)
  })
})

describe("run histories", () => {
  it("are 21 distinct histories", () => {
    expect(histories.histories).toHaveLength(21)
    expect(
      new Set(histories.histories.map((h) => h.id)).size
    ).toBe(21)
  })
})
