import { spawn, spawnSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { setTimeout as sleep } from "node:timers/promises"

import { format, resolveConfig } from "prettier"

import {
  createAccountWithIdentity,
  withSystem,
  type RunRow,
} from "@/lib/data-access"
import {
  openJobQueue,
  runQueue,
  runQueueOptions,
} from "@/lib/jobs"
import { saveAgent } from "@/modules/agents"
import { requestRun } from "@/modules/runs"
import { workRuns } from "@/worker/run-jobs"

import { freshStack, seconds } from "./support/stack"

// Recovery drills the development stack can run: a worker crash, a lease
// that expires, every interrupted run reaching an end, and a restore from a
// backup. Queue settings are the deployed ones. Run with `pnpm drills`.
const { db, pool } = await freshStack()
const compose = [
  "compose",
  "-f",
  "docker/compose.test.yaml",
  "exec",
  "-T",
  "database-test",
]
const dbName = "ai_agent_platform_test"
const log = (line: string) =>
  console.log(`${new Date().toISOString()} ${line}`)

const account = (subject: string) =>
  withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "drill",
      subject,
      email: null,
      timezone: "UTC",
    })
  )

async function queuedRun(subject: string) {
  const accountId = await account(subject)
  const saved = await saveAgent(db, accountId, {
    name: subject,
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  const run = await requestRun(db, accountId, saved.id)
  if (!run?.ok) throw new Error("not queued")
  return run.run.id
}

const status = async (id: string) =>
  (
    await pool.query<{
      status: string
      reason: string | null
    }>(
      "select status, failure_reason reason from runs where id = $1",
      [id]
    )
  ).rows[0]

async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  ms: number
) {
  const end = Date.now() + ms
  for (;;) {
    const value = await read()
    if (done(value) || Date.now() > end) return value
    await sleep(500)
  }
}

const isTerminal = (s: string) =>
  ["completed", "failed", "cancelled"].includes(s)

const stoppers: (() => Promise<unknown>)[] = []
async function worker(
  execute: (run: RunRow) => Promise<unknown>
) {
  const boss = await openJobQueue(db, { supervise: true })
  stoppers.push(() => boss.stop({ graceful: false }))
  await workRuns({ boss, db, execute })
  return boss
}
const complete = (run: RunRow) =>
  pool.query(
    "update runs set status = 'completed', ended_at = now() where id = $1",
    [run.id]
  )
function hangingWorker() {
  return spawn(
    process.execPath,
    ["--import", "tsx", "tests/support/hanging-worker.ts"],
    { stdio: "ignore" }
  )
}

type Result = {
  name: string
  pass: boolean
  detail: string[]
}
const results: Result[] = []

// ---- 1. worker crash
{
  log("drill: worker crash")
  const id = await queuedRun("crash")
  const child = hangingWorker()
  const running = await until(
    () => status(id),
    (r) => r.status === "running",
    60_000
  )
  const killedAt = Date.now()
  child.kill("SIGKILL")
  await worker(complete)
  const end = await until(
    () => status(id),
    (r) => isTerminal(r.status),
    180_000
  )
  const took = Date.now() - killedAt
  results.push({
    name: "Worker crash during a run",
    pass:
      running.status === "running" &&
      end.status === "completed",
    detail: [
      `A worker process took the run and was killed with the run running (heartbeat window ${runQueueOptions.heartbeatSeconds} s).`,
      `A second worker took the run after ${seconds(took)} s and the run ended ${end.status}.`,
    ],
  })
  await Promise.all(stoppers.splice(0).map((s) => s()))
}

// ---- 2. lease expiry
// with two workers, so the retry has a free worker, and with one, so the
// worker holding the run must let go of it for the retry to be fetched
for (const count of [2, 1]) {
  log(`drill: lease expiry, ${count} worker(s)`)
  const expire = 20
  const boss = await openJobQueue(db)
  const { policy: _, ...options } = runQueueOptions
  await boss.updateQueue(runQueue, {
    ...options,
    expireInSeconds: expire,
    retryDelay: 1,
  })
  await boss.stop()
  const id = await queuedRun(`lease-${count}`)
  const begun = Date.now()
  let attempts = 0
  // workers that stay alive and heartbeating but never finish a run
  for (let k = 0; k < count; k++)
    await worker(async () => {
      attempts++
      await new Promise(() => {})
    })
  const end = await until(
    () => status(id),
    (r) => isTerminal(r.status),
    180_000
  )
  const took = Date.now() - begun
  const restore = await openJobQueue(db)
  await restore.updateQueue(runQueue, options)
  await restore.stop()
  results.push({
    name:
      count === 1
        ? "Lease expiry, one worker"
        : "Lease expiry",
    pass: end.status === "failed" && attempts === 2,
    detail: [
      `The job's active-time limit was set to ${expire} s for the drill (deployed: ${runQueueOptions.expireInSeconds} s) and restored afterwards.`,
      `${count} worker(s) held the job; it expired and was retried once (${attempts} attempts in all); the run ended ${end.status} with reason ${end.reason} after ${seconds(took)} s.`,
    ],
  })
  await Promise.all(stoppers.splice(0).map((s) => s()))
}

// ---- 3. every interrupted run reaches an end
{
  log("drill: interrupted runs")
  const holders = 5
  const total = 12
  const ids: string[] = []
  for (let i = 0; i < total; i++)
    ids.push(await queuedRun(`bulk-${i}`))
  const children = Array.from(
    { length: holders },
    hangingWorker
  )
  await until(
    async () =>
      (
        await pool.query<{ n: number }>(
          "select count(*)::int n from runs where status = 'running'"
        )
      ).rows[0].n,
    (n) => n >= holders,
    60_000
  )
  const interrupted = (
    await pool.query<{ n: number }>(
      "select count(*)::int n from runs where status = 'running'"
    )
  ).rows[0].n
  const killedAt = Date.now()
  for (const child of children) child.kill("SIGKILL")
  await worker(complete)
  await worker(complete)
  const left = await until(
    async () =>
      (
        await pool.query<{ n: number }>(
          "select count(*)::int n from runs where status in ('queued','running')"
        )
      ).rows[0].n,
    (n) => n === 0,
    240_000
  )
  const took = Date.now() - killedAt
  const states = (
    await pool.query<{ status: string; n: number }>(
      "select status, count(*)::int n from runs group by status order by status"
    )
  ).rows
  results.push({
    name: "Every interrupted run reaches an end",
    pass: left === 0,
    detail: [
      `${total} runs queued, ${holders} worker processes each held one; ${interrupted} runs were running when all ${holders} were killed.`,
      `Two replacement workers took the rest. Runs not yet ended after ${seconds(took)} s: ${left}.`,
      `Final states of every run in the database: ${states.map((s) => `${s.status} ${s.n}`).join(", ")}.`,
      `Limit in the target: every run ended within 20 minutes of starting; this drill ended all runs ${seconds(took)} s after the kill.`,
    ],
  })
  await Promise.all(stoppers.splice(0).map((s) => s()))
}

// ---- 4. restore from a backup
{
  log("drill: restore")
  const count = async (name: string, query: string) =>
    (await pool.query<{ n: string }>(query)).rows[0].n
  const fingerprint = async () => ({
    accounts: await count(
      "a",
      "select count(*) n from accounts"
    ),
    agents: await count(
      "g",
      "select count(*) n from agents"
    ),
    runs: await count("r", "select count(*) n from runs"),
    runsHash: await count(
      "h",
      "select md5(string_agg(id::text || status, ',' order by id)) n from runs"
    ),
  })
  const before = await fingerprint()
  const t0 = Date.now()
  const dump = spawnSync(
    "docker",
    [...compose, "pg_dump", "-Fc", "-U", "root", dbName],
    { maxBuffer: 1 << 30 }
  )
  if (dump.status !== 0)
    throw new Error(String(dump.stderr))
  const backupMs = Date.now() - t0
  const sql = (q: string) =>
    spawnSync(
      "docker",
      [
        ...compose,
        "psql",
        "-U",
        "root",
        "-d",
        "postgres",
        "-c",
        q,
      ],
      { encoding: "utf8" }
    )
  sql("drop database if exists restore_check")
  sql("create database restore_check")
  const t1 = Date.now()
  const restored = spawnSync(
    "docker",
    [
      ...compose,
      "pg_restore",
      "-U",
      "root",
      "-d",
      "restore_check",
      "--no-owner",
    ],
    { input: dump.stdout, maxBuffer: 1 << 28 }
  )
  const restoreMs = Date.now() - t1
  const restoreOut = String(restored.stderr).trim()
  const q = (query: string) =>
    String(
      spawnSync(
        "docker",
        [
          ...compose,
          "psql",
          "-U",
          "root",
          "-d",
          "restore_check",
          "-At",
          "-c",
          query,
        ],
        { encoding: "utf8" }
      ).stdout
    ).trim()
  const after = {
    accounts: q("select count(*) from accounts"),
    agents: q("select count(*) from agents"),
    runs: q("select count(*) from runs"),
    runsHash: q(
      "select md5(string_agg(id::text || status, ',' order by id)) from runs"
    ),
  }
  sql("drop database restore_check")
  const same =
    JSON.stringify(before) === JSON.stringify(after)
  results.push({
    name: "Restore from a backup",
    pass: same,
    detail: [
      `Backup of ${(dump.stdout.length / 1024).toFixed(0)} KiB (custom format) took ${seconds(backupMs)} s.`,
      `Restore into a new, empty database took ${seconds(restoreMs)} s${restoreOut ? `; restore messages: ${restoreOut.slice(0, 200)}` : ""}.`,
      `Accounts, agents, runs and a checksum of every run and its state ${same ? "match" : "DO NOT match"} between the source and the restored copy (${before.accounts} accounts, ${before.agents} agents, ${before.runs} runs).`,
      "This is a dump and restore on one container. It shows the data survives a restore; it does not measure the managed store's backup, point-in-time recovery or the loss window.",
    ],
  })
}

await pool.end()

const lines = [
  "# Recovery drills",
  "",
  "**Development stack, not staging.** One database container and local worker processes, with the",
  "deployed queue settings unless a drill says otherwise.",
  "",
  `Run on ${new Date().toISOString().slice(0, 10)} with \`pnpm drills\`.`,
  "",
  "| Drill | Result |",
  "| --- | --- |",
  ...results.map(
    (r) => `| ${r.name} | ${r.pass ? "passed" : "FAILED"} |`
  ),
  "",
  ...results.flatMap((r) => [
    `## ${r.name}`,
    "",
    ...r.detail.map((d) => `- ${d}`),
    "",
  ]),
  "## Not run (need staging)",
  "",
  "- Service continues through a failed instance of the web, worker or gateway service.",
  "- Service continues through a failover of the managed store, with in-flight transactions retried and",
  "  job heartbeats resuming.",
  "- Availability of sign-in, dashboard and run start over a month (99.5% target).",
  "- Backup and restore on the managed store, including the time to restore and the data loss window.",
  "",
]
mkdirSync(".reports/drills", { recursive: true })
const reportFile = ".reports/drills/recovery-drills.md"
// formatted as the repository formats markdown, so a rerun differs only in
// its figures
writeFileSync(
  reportFile,
  await format(lines.join("\n"), {
    ...(await resolveConfig(reportFile)),
    filepath: reportFile,
  })
)
log("report written to .reports/drills/recovery-drills.md")
process.exit(results.every((r) => r.pass) ? 0 : 1)
