import { mkdirSync, writeFileSync } from "node:fs"
import { cpus, totalmem } from "node:os"
import { setTimeout as sleep } from "node:timers/promises"

import {
  createAccountWithIdentity,
  withSystem,
  type RunRow,
} from "@/lib/data-access"
import { openJobQueue } from "@/lib/jobs"
import { saveAgent } from "@/modules/agents"
import { summaryFor } from "@/modules/dashboard"
import { setSchedule } from "@/modules/runs"
import { workRuns } from "@/worker/run-jobs"
import { schedulerLoop } from "@/worker/scheduler-loop"

import {
  freshStack,
  inPool,
  percentile,
  seconds,
  sizedDatabase,
} from "./support/stack"

// Load and burst test against the development stack: the planned scale of
// accounts, one scheduled agent each, all due in the same minute, run by the
// real scheduler loop and the real job workers. The model call of a run is
// replaced by a wait of RUN_MS. Run it with `pnpm load:test`.
//
// LOAD_AGENTS     accounts, each with one agent due in the burst (10000)
// LOAD_WORKERS    worker queue clients, each takes one run at a time (30)
// LOAD_RUN_MS     simulated duration of one run (1000)
// LOAD_USERS      concurrent dashboard readers (1000)
// LOAD_MAX_WAIT_S longest wait for the burst to finish (1200)
const num = (name: string, fallback: number) =>
  Number(process.env[name] ?? fallback)
const agents = num("LOAD_AGENTS", 10_000)
const workerCount = num("LOAD_WORKERS", 30)
const runMs = num("LOAD_RUN_MS", 1000)
const users = Math.min(num("LOAD_USERS", 1000), agents)
const maxWaitMs = num("LOAD_MAX_WAIT_S", 1200) * 1000

const targets = {
  punctualityShare: 0.99,
  punctualityLimitMs: 60_000,
  dashboardP95Ms: 2000,
}

const log = (line: string) =>
  console.log(`${new Date().toISOString()} ${line}`)

const { db: setupDb, pool: setupPool } = await freshStack()
const work = sizedDatabase(50)
const sched = sizedDatabase(10)
const read = sizedDatabase(15)
const workDb = work.db
const schedDb = sched.db
const readDb = read.db

// ---- seed
log(`seeding ${agents} accounts with one agent each`)
const seedStart = Date.now()
const owners: { accountId: string; agentId: string }[] = []
const ids = Array.from({ length: agents }, (_, i) => i)
await inPool(ids, 20, async (i) => {
  const accountId = await withSystem(
    setupDb,
    "auth",
    (scope) =>
      createAccountWithIdentity(scope, {
        provider: "load",
        subject: `load-${i}`,
        email: null,
        timezone: "UTC",
      })
  )
  const saved = await saveAgent(setupDb, accountId, {
    name: `Load agent ${i}`,
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  owners.push({ accountId, agentId: saved.id })
})
const seedMs = Date.now() - seedStart
log(`seeded in ${seconds(seedMs)} s`)

// the burst minute: after the schedules below are set, on a minute boundary
const target = new Date(
  Math.ceil((Date.now() + seedMs * 1.5 + 45_000) / 60_000) *
    60_000
)
const time = `${String(target.getUTCHours()).padStart(2, "0")}:${String(target.getUTCMinutes()).padStart(2, "0")}`
log(
  `setting schedules, burst due at ${target.toISOString()}`
)
await inPool(owners, 20, (o) =>
  setSchedule(setupDb, o.accountId, o.agentId, {
    kind: "daily",
    time,
  })
)
if (Date.now() >= target.getTime())
  throw new Error(
    "schedules were set after the burst minute"
  )

// ---- scheduler and workers, as a deployed worker runs them
const stop = new AbortController()
let schedulerErrors = 0
const scheduling = schedulerLoop({
  db: schedDb,
  signal: stop.signal,
  onError: (error) => {
    schedulerErrors++
    log(`scheduler error: ${String(error)}`)
  },
})
const bosses = []
for (let k = 0; k < workerCount; k++) {
  const boss = await openJobQueue(workDb, {
    supervise: k < 2,
  })
  bosses.push(boss)
  await workRuns({
    boss,
    db: workDb,
    execute: async (run: RunRow) => {
      await sleep(runMs)
      await workDb.$client.query(
        "update runs set status = 'completed', ended_at = now() where id = $1",
        [run.id]
      )
    },
  })
}
log(`${workerCount} workers and the scheduler are running`)

// ---- dashboard reads: `users` accounts at once
async function dashboard(label: string) {
  const sample = owners.slice(0, users)
  const latencies: number[] = []
  let failed = 0
  const begin = Date.now()
  await Promise.all(
    sample.map(async (o) => {
      const t = Date.now()
      try {
        await summaryFor(readDb, o.accountId)
        latencies.push(Date.now() - t)
      } catch {
        failed++
      }
    })
  )
  const result = {
    label,
    users: sample.length,
    failed,
    p50: percentile(latencies, 50),
    p95: percentile(latencies, 95),
    max: Math.max(...latencies),
    totalMs: Date.now() - begin,
  }
  log(
    `dashboard (${label}): p95 ${seconds(result.p95)} s, max ${seconds(result.max)} s, failed ${failed}`
  )
  return result
}

// ---- wait for the burst
const timeline: string[] = []
const counts = async () =>
  (
    await setupPool.query<{ status: string; n: number }>(
      "select status, count(*)::int n from runs where due_at = $1 group by status",
      [target]
    )
  ).rows
const terminal = new Set([
  "completed",
  "failed",
  "cancelled",
])
await sleep(Math.max(0, target.getTime() - Date.now()))
log("burst minute reached")
const dashboardDuring: Awaited<
  ReturnType<typeof dashboard>
>[] = []
let during = false
const deadline = Date.now() + maxWaitMs
let finished = false
let lastRows: { status: string; n: number }[] = []
while (Date.now() < deadline) {
  await sleep(10_000)
  lastRows = await counts()
  const at = Math.round(
    (Date.now() - target.getTime()) / 1000
  )
  const line = `+${at}s ${lastRows.map((r) => `${r.status} ${r.n}`).join(", ") || "no runs yet"}`
  timeline.push(line)
  log(line)
  if (!during && lastRows.length > 0) {
    during = true
    dashboardDuring.push(
      await dashboard("during the burst")
    )
  }
  const done = lastRows
    .filter((r) => terminal.has(r.status))
    .reduce((s, r) => s + r.n, 0)
  if (done >= agents) {
    finished = true
    break
  }
}
const burstEndedAt = Date.now()
const dashboardAfter = await dashboard("after the burst")

// ---- figures
const { rows } = await setupPool.query<{
  created: number
  queued: number
  lag: number
  total: number
}>(
  `select extract(epoch from (queued_at - due_at)) * 1000 created,
          extract(epoch from (started_at - queued_at)) * 1000 queued,
          extract(epoch from (started_at - due_at)) * 1000 lag,
          extract(epoch from (ended_at - due_at)) * 1000 total
     from runs where due_at = $1 and started_at is not null`,
  [target]
)
const unstarted = agents - rows.length
const lags = rows.map((r) => Number(r.lag))
const onTime = lags.filter(
  (l) => l <= targets.punctualityLimitMs
).length
const share = onTime / agents
const lastStart = Math.max(
  ...(
    await setupPool.query<{ t: number }>(
      "select extract(epoch from (max(started_at) - $1::timestamptz)) * 1000 t from runs where due_at = $1",
      [target]
    )
  ).rows.map((r) => Number(r.t))
)
const statusRows = await counts()

stop.abort()
await scheduling
for (const boss of bosses)
  await boss.stop({ graceful: false })
await setupPool.end()
await work.pool.end()
await sched.pool.end()
await read.pool.end()

const during1 = dashboardDuring[0]
const verdict = (ok: boolean) => (ok ? "met" : "NOT MET")
const punctualOk = share >= targets.punctualityShare
const dashOk = (d?: { p95: number; failed: number }) =>
  !!d && d.failed === 0 && d.p95 <= targets.dashboardP95Ms
const throughput = rows.length / (lastStart / 1000)

const lines: string[] = []
lines.push(
  "# Load and burst test",
  "",
  "**Development stack, not staging.** One machine runs the database, the scheduler, the workers and",
  "the dashboard reads, so these figures show how the code behaves under the planned load on a",
  "single host. They are not evidence that the deployed service meets its targets.",
  "",
  `Run on ${new Date().toISOString().slice(0, 10)} with \`pnpm load:test\`.`,
  "",
  "## Setup",
  "",
  `- Planned scale: ${agents} accounts, one scheduled agent each; all ${agents} come due in the same minute`,
  "  (the planning burst is a tenth of 100,000 daily runs in one minute).",
  `- Workers: ${workerCount} job queue clients on one shared pool, each handling one run at a time.`,
  `- The model call of a run is replaced by a wait of ${runMs} ms; everything else is the real path:`,
  "  the scheduler loop (15 s interval), run creation, the job queue, claiming the run and its",
  "  completion write.",
  `- Dashboard reads: ${users} accounts read their dashboard at once through the dashboard module,`,
  "  on a pool of 15 connections. This measures the data read, not the browser, network or rendering.",
  `- Host: ${cpus().length} logical CPUs, ${(totalmem() / 2 ** 30).toFixed(0)} GiB memory, Node ${process.version}, Postgres 18 in a container.`,
  `- Seeding ${agents} accounts took ${seconds(seedMs)} s.`,
  "",
  "## Figures against targets",
  "",
  "| Target | Figure | Result |",
  "| --- | --- | --- |",
  `| At least 99% of scheduled runs start within 60 s of due time | ${(share * 100).toFixed(1)}% (${onTime} of ${agents}) | ${verdict(punctualOk)} |`,
  `| Dashboard content within 2 s, 95th percentile, 1,000 concurrent users | ${seconds(dashboardAfter.p95)} s after the burst; ${during1 ? seconds(during1.p95) + " s during the burst" : "not measured during the burst"} | ${verdict(dashOk(dashboardAfter) && dashOk(during1))} |`,
  `| Both targets hold at the planned scale | punctuality ${verdict(punctualOk)}, dashboard ${verdict(dashOk(dashboardAfter) && dashOk(during1))} | ${verdict(punctualOk && dashOk(dashboardAfter) && dashOk(during1))} |`,
  "",
  "## Claim lag (due time to the run being claimed by a worker)",
  "",
  "| Figure | Seconds |",
  "| --- | --- |",
  `| Median | ${seconds(percentile(lags, 50))} |`,
  `| 95th percentile | ${seconds(percentile(lags, 95))} |`,
  `| 99th percentile | ${seconds(percentile(lags, 99))} |`,
  `| Longest | ${seconds(Math.max(...lags))} |`,
  `| Median, due time to run created by the scheduler | ${seconds(
    percentile(
      rows.map((r) => Number(r.created)),
      50
    )
  )} |`,
  `| 95th percentile, run created to run claimed (queue wait) | ${seconds(
    percentile(
      rows.map((r) => Number(r.queued)),
      95
    )
  )} |`,
  "",
  `Runs never started: ${unstarted}. Final states: ${statusRows.map((r) => `${r.status} ${r.n}`).join(", ") || "none"}.`,
  `Burst finished: ${finished ? `yes, ${seconds(burstEndedAt - target.getTime())} s after the due time` : "no, the wait limit passed first"}.`,
  `Throughput: ${throughput.toFixed(1)} runs started per second over the burst (planning figure at the peak: about 170 per second).`,
  `Scheduler errors during the test: ${schedulerErrors}.`,
  "",
  "## Findings",
  "",
  `- The scheduler creates runs one agent at a time: the median run was created ${seconds(
    percentile(
      rows.map((r) => Number(r.created)),
      50
    )
  )} s after its due time, before any worker could claim it.`,
  `- Each worker queue client takes one run at a time and fetches on the queue polling interval: ${(throughput / workerCount).toFixed(2)} runs per second per worker for runs of ${runMs} ms. Reaching the planning peak of about 170 starts per second needs a different per-worker concurrency or far more workers; the capacity model needs this measured figure.`,
  "- A failed target is reported as it is; nothing was tuned to pass.",
  "",
  "## Dashboard latency",
  "",
  "| When | Users | Failed | Median (s) | 95th percentile (s) | Longest (s) |",
  "| --- | --- | --- | --- | --- | --- |",
  ...[...dashboardDuring, dashboardAfter].map(
    (d) =>
      `| ${d.label} | ${d.users} | ${d.failed} | ${seconds(d.p50)} | ${seconds(d.p95)} | ${seconds(d.max)} |`
  ),
  "",
  "## Timeline (seconds after the due time)",
  "",
  ...timeline.map((t) => `- ${t}`),
  ""
)
mkdirSync("docs/evidence", { recursive: true })
writeFileSync(
  "docs/evidence/load-and-burst.md",
  lines.join("\n")
)
log("report written to docs/evidence/load-and-burst.md")
process.exit(0)
