import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import {
  ANALYSIS_FILE,
  buildLoadReport,
  REPORT_FILE,
  writeLoadReport,
  type LoadFigures,
} from "./load-report"

const dash = (label: string, p95: number, failed = 0) => ({
  label,
  users: 1000,
  failed,
  p50: p95 / 2,
  p95,
  max: p95 * 1.1,
})

const figures: LoadFigures = {
  date: "2026-01-02",
  agents: 100,
  workerCount: 10,
  runMs: 1000,
  users: 100,
  cpuCount: 8,
  memGiB: 16,
  nodeVersion: "v24.0.0",
  seedMs: 5000,
  targets: {
    punctualityShare: 0.99,
    punctualityLimitMs: 60_000,
    dashboardP95Ms: 2000,
  },
  lags: Array.from(
    { length: 100 },
    (_, i) => (i + 1) * 1000
  ),
  createdLags: Array.from({ length: 100 }, () => 40_000),
  queuedLags: Array.from({ length: 100 }, () => 3000),
  unstarted: 0,
  statusCounts: [{ status: "completed", n: 100 }],
  finished: true,
  burstSeconds: 120,
  throughput: 50,
  schedulerErrors: 0,
  dashboardDuring: [dash("during the burst", 4000, 10)],
  dashboardAfter: dash("after the burst", 1500),
  timeline: ["+10s no runs yet"],
}

const handWritten =
  "Hand-written reading: the connection cap is the likely limit."

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0))
    rmSync(d, { recursive: true, force: true })
})

describe("load report", () => {
  it("never writes interpretation and leaves the analysis file as it is", () => {
    const dir = mkdtempSync(
      path.join(tmpdir(), "load-report-")
    )
    dirs.push(dir)
    mkdirSync(dir, { recursive: true })
    const analysis = path.join(dir, ANALYSIS_FILE)
    writeFileSync(analysis, handWritten)
    // a report that an earlier run or a hand edit filled with interpretation
    writeFileSync(
      path.join(dir, REPORT_FILE),
      `## Findings\n\n${handWritten}`
    )

    writeLoadReport(dir, figures)

    expect(readFileSync(analysis, "utf8")).toBe(handWritten)
    const report = readFileSync(
      path.join(dir, REPORT_FILE),
      "utf8"
    )
    expect(report).not.toContain(handWritten)
    expect(report).toContain(`](${ANALYSIS_FILE})`)
  })

  it("labels the generated findings as measured", () => {
    const report = buildLoadReport(figures)
    const findings = report
      .split("## Findings")[1]
      .split("## Dashboard")[0]
    const bullets = findings
      .split("\n")
      .filter((l) => l.startsWith("- Measured:"))
    expect(bullets).toHaveLength(2)
    expect(bullets[0]).toContain("40.00 s")
    expect(bullets[1]).toContain(
      "5.00 runs per second per worker"
    )
  })

  it("reports punctuality and dashboard results from the figures", () => {
    const report = buildLoadReport(figures)
    expect(report).toContain("60.0% (60 of 100) | NOT MET")
    expect(report).toContain(
      "punctuality NOT MET, dashboard NOT MET"
    )
  })
})
