import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

import { percentile, seconds } from "./stack"

export const REPORT_FILE = "load-and-burst.md"
export const ANALYSIS_FILE = "load-and-burst-analysis.md"

export type DashboardFigures = {
  label: string
  users: number
  failed: number
  p50: number
  p95: number
  max: number
}

export type LoadFigures = {
  date: string
  agents: number
  workerCount: number
  runMs: number
  users: number
  cpuCount: number
  memGiB: number
  nodeVersion: string
  seedMs: number
  targets: {
    punctualityShare: number
    punctualityLimitMs: number
    dashboardP95Ms: number
  }
  /** per started run, in ms: due time to claim */
  lags: number[]
  /** per started run, in ms: due time to run created */
  createdLags: number[]
  /** per started run, in ms: run created to run claimed */
  queuedLags: number[]
  unstarted: number
  statusCounts: { status: string; n: number }[]
  finished: boolean
  burstSeconds: number
  throughput: number
  schedulerErrors: number
  dashboardDuring: DashboardFigures[]
  dashboardAfter: DashboardFigures
  timeline: string[]
}

const verdict = (ok: boolean) => (ok ? "met" : "NOT MET")

/**
 * The report holds measured text only. Interpretation is written by hand in
 * ANALYSIS_FILE, which no script writes; the report links to it.
 */
export function buildLoadReport(f: LoadFigures): string {
  const onTime = f.lags.filter(
    (l) => l <= f.targets.punctualityLimitMs
  ).length
  const share = onTime / f.agents
  const punctualOk = share >= f.targets.punctualityShare
  const dashOk = (d?: DashboardFigures) =>
    !!d &&
    d.failed === 0 &&
    d.p95 <= f.targets.dashboardP95Ms
  const during1 = f.dashboardDuring[0]
  const dashAll =
    dashOk(f.dashboardAfter) && dashOk(during1)
  const medianCreated = seconds(
    percentile(f.createdLags, 50)
  )
  const lines = [
    "# Load and burst test",
    "",
    "**Development stack, not staging.** One machine runs the database, the scheduler, the workers and",
    "the dashboard reads, so these figures show how the code behaves under the planned load on a",
    "single host. They are not evidence that the deployed service meets its targets.",
    "",
    `Run on ${f.date} with \`pnpm load:test\`. This file is generated and rewritten by every run;`,
    `the interpretation of the figures is in [${ANALYSIS_FILE}](${ANALYSIS_FILE}).`,
    "",
    "## Setup",
    "",
    `- Planned scale: ${f.agents} accounts, one scheduled agent each; all ${f.agents} come due in the same minute`,
    "  (the planning burst is a tenth of 100,000 daily runs in one minute).",
    `- Workers: ${f.workerCount} job queue clients on one shared pool, each handling one run at a time.`,
    `- The model call of a run is replaced by a wait of ${f.runMs} ms; everything else is the real path:`,
    "  the scheduler loop (15 s interval), run creation, the job queue, claiming the run and its",
    "  completion write.",
    `- Dashboard reads: ${f.users} accounts read their dashboard at once through the dashboard module,`,
    "  on a pool of 15 connections. This measures the data read, not the browser, network or rendering.",
    `- Host: ${f.cpuCount} logical CPUs, ${f.memGiB.toFixed(0)} GiB memory, Node ${f.nodeVersion}, Postgres 18 in a container.`,
    `- Seeding ${f.agents} accounts took ${seconds(f.seedMs)} s.`,
    "",
    "## Figures against targets",
    "",
    "| Target | Figure | Result |",
    "| --- | --- | --- |",
    `| At least 99% of scheduled runs start within 60 s of due time, at up to 4800 runs a minute per worker process (the 10000-run burst needs at least 3 worker processes) |${(share * 100).toFixed(1)}% (${onTime} of ${f.agents}) | ${verdict(punctualOk)} |`,
    `| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users | ${seconds(f.dashboardAfter.p95)} s after the burst; ${during1 ? seconds(during1.p95) + " s during the burst" : "not measured during the burst"} | ${verdict(dashAll)} |`,
    `| Both targets hold at the planned scale | punctuality ${verdict(punctualOk)}, dashboard ${verdict(dashAll)} | ${verdict(punctualOk && dashAll)} |`,
    "",
    "## Claim lag (due time to the run being claimed by a worker)",
    "",
    "| Figure | Seconds |",
    "| --- | --- |",
    `| Median | ${seconds(percentile(f.lags, 50))} |`,
    `| 95th percentile | ${seconds(percentile(f.lags, 95))} |`,
    `| 99th percentile | ${seconds(percentile(f.lags, 99))} |`,
    `| Longest | ${seconds(Math.max(...f.lags))} |`,
    `| Median, due time to run created by the scheduler | ${medianCreated} |`,
    `| 95th percentile, run created to run claimed (queue wait) | ${seconds(percentile(f.queuedLags, 95))} |`,
    "",
    `Runs never started: ${f.unstarted}. Final states: ${f.statusCounts.map((r) => `${r.status} ${r.n}`).join(", ") || "none"}.`,
    `Burst finished: ${f.finished ? `yes, ${seconds(f.burstSeconds * 1000)} s after the due time` : "no, the wait limit passed first"}.`,
    `Throughput: ${f.throughput.toFixed(1)} runs started per second over the burst (planning figure at the peak: about 170 per second).`,
    `Scheduler errors during the test: ${f.schedulerErrors}.`,
    "",
    "## Findings",
    "",
    `- Measured: the median run was created ${medianCreated} s after its due time, before any worker could claim it.`,
    `- Measured: ${(f.throughput / f.workerCount).toFixed(2)} runs per second per worker, for runs of ${f.runMs} ms.`,
    `- A failed target is reported as it is. What the figures mean is in [${ANALYSIS_FILE}](${ANALYSIS_FILE}).`,
    "",
    "## Dashboard latency",
    "",
    "| When | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |",
    "| --- | --- | --- | --- | --- | --- |",
    ...[...f.dashboardDuring, f.dashboardAfter].map(
      (d) =>
        `| ${d.label} | ${d.users} | ${d.failed} | ${seconds(d.p50)} | ${seconds(d.p95)} | ${seconds(d.max)} |`
    ),
    "",
    "## Timeline (seconds after the due time)",
    "",
    ...f.timeline.map((t) => `- ${t}`),
    "",
  ]
  return lines.join("\n")
}

/** Writes the report only; the analysis file next to it is never touched. */
export function writeLoadReport(
  dir: string,
  f: LoadFigures
): string {
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, REPORT_FILE)
  writeFileSync(file, buildLoadReport(f))
  return file
}
