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

import { writeLoadReport } from "./support/load-report"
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

const throughput = rows.length / (lastStart / 1000)

writeLoadReport(".reports/load-test", {
  date: new Date().toISOString().slice(0, 10),
  agents,
  workerCount,
  runMs,
  users,
  cpuCount: cpus().length,
  memGiB: totalmem() / 2 ** 30,
  nodeVersion: process.version,
  seedMs,
  targets,
  lags,
  createdLags: rows.map((r) => Number(r.created)),
  queuedLags: rows.map((r) => Number(r.queued)),
  unstarted,
  statusCounts: statusRows.map((r) => ({
    status: r.status,
    n: Number(r.n),
  })),
  finished,
  burstSeconds: (burstEndedAt - target.getTime()) / 1000,
  throughput,
  schedulerErrors,
  dashboardDuring,
  dashboardAfter,
  timeline,
})
log(
  "report written to .reports/load-test/load-and-burst.md"
)
process.exit(0)
