import { spawn } from "node:child_process"
import { setTimeout as sleep } from "node:timers/promises"

import type { PgBoss } from "pg-boss"
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  createAccountWithIdentity,
  createDatabase,
  withSystem,
  type RunRow,
} from "@/lib/data-access"
import {
  openJobQueue,
  runQueue,
  runQueueOptions,
} from "@/lib/jobs"
import { saveAgent } from "@/modules/agents"
import {
  requestRun,
  setSchedule,
  tick,
} from "@/modules/runs"
import { workRuns } from "@/worker/run-jobs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
// a second worker process has its own pool
const other = createDatabase(process.env.DATABASE_URL ?? "")
const workers: PgBoss[] = []

// short timings, so a lost heartbeat and a retry happen within the test
beforeAll(async () => {
  const boss = await openJobQueue(store.db)
  await boss.updateQueue(runQueue, {
    heartbeatSeconds: 10,
    retryDelay: 1,
  })
  await boss.stop()
})
afterAll(async () => {
  const boss = await openJobQueue(store.db)
  const { policy: _, ...options } = runQueueOptions
  await boss.updateQueue(runQueue, options)
  await boss.stop()
  await other.pool.end()
  await store.close()
})
afterEach(async () => {
  await setLease(runQueueOptions.expireInSeconds)
  for (const boss of workers.splice(0))
    await boss.stop({ graceful: false })
})

// the active-time limit of jobs added from now on; the queue is restored
// after each test
async function setLease(expireInSeconds: number) {
  const boss = await openJobQueue(store.db)
  const { policy: _, ...options } = runQueueOptions
  await boss.updateQueue(runQueue, {
    ...options,
    heartbeatSeconds: 10,
    retryDelay: 1,
    expireInSeconds,
  })
  await boss.stop()
}

let accountId: string

const account = (subject: string) =>
  withSystem(store.db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject,
      email: null,
      timezone: "UTC",
    })
  )

beforeEach(async () => {
  await store.reset()
  accountId = await account("s")
})

async function agent(name = "Agent", owner = accountId) {
  const saved = await saveAgent(store.db, owner, {
    name,
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  return saved.id
}

const complete = (run: RunRow) =>
  store.pool.query(
    "update runs set status = 'completed', ended_at = now() where id = $1",
    [run.id]
  )

// a worker on `db` whose executor is `execute`; supervising, as a deployed
// worker does
async function worker(
  execute: (run: RunRow) => Promise<unknown>,
  db = store.db
) {
  const boss = await openJobQueue(db, { supervise: true })
  workers.push(boss)
  await workRuns({ boss, db, execute })
  return boss
}

async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  ms = 40_000
) {
  const end = Date.now() + ms
  for (;;) {
    const value = await read()
    if (done(value) || Date.now() > end) return value
    await sleep(250)
  }
}

const runRow = async (id: string) =>
  (
    await store.pool.query<{
      status: string
      failure_reason: string | null
    }>(
      "select status, failure_reason from runs where id = $1",
      [id]
    )
  ).rows[0]

const jobsOf = async (id: string) =>
  (
    await store.pool.query<{ n: number }>(
      "select count(*)::int n from pgboss.job where name = $1 and singleton_key = $2",
      [runQueue, id]
    )
  ).rows[0].n

describe("runs on the job queue", () => {
  it("a run started twice with one key is one job and runs once", async () => {
    const id = await agent()
    const first = await requestRun(
      store.db,
      accountId,
      id,
      {
        idempotencyKey: "k1",
      }
    )
    const second = await requestRun(
      store.db,
      accountId,
      id,
      {
        idempotencyKey: "k1",
      }
    )
    if (!first?.ok || !second?.ok)
      throw new Error("not queued")
    expect(second.run.id).toBe(first.run.id)
    expect(await jobsOf(first.run.id)).toBe(1)

    const executed: string[] = []
    await worker(async (run) => {
      executed.push(run.id)
      await complete(run)
    })
    const done = await until(
      () => runRow(first.run.id),
      (r) => r.status === "completed"
    )
    expect(done.status).toBe("completed")
    expect(executed).toEqual([first.run.id])
  })

  it("a worker stopped mid-run leaves the run retried within the heartbeat window", async () => {
    const id = await agent()
    const queued = await requestRun(store.db, accountId, id)
    if (!queued?.ok) throw new Error("not queued")

    // a separate worker process takes the run and is killed holding it
    const child = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "tests/support/hanging-worker.ts",
      ],
      { stdio: "ignore" }
    )
    await until(
      () => runRow(queued.run.id),
      (r) => r.status === "running"
    )
    child.kill("SIGKILL")

    const started = Date.now()
    const attempts: string[] = []
    await worker(async (run) => {
      attempts.push(run.status)
      await complete(run)
    })
    const done = await until(
      () => runRow(queued.run.id),
      (r) => r.status === "completed"
    )
    expect(done.status).toBe("completed")
    // the retry takes the run as it was left, running
    expect(attempts).toEqual(["running"])
    // after the heartbeat window (10 s here), within one more supervision pass
    expect(Date.now() - started).toBeGreaterThan(8_000)
    expect(Date.now() - started).toBeLessThan(40_000)
  }, 60_000)

  it("two workers never execute one run", async () => {
    // four accounts of three agents, one run each
    const runs = []
    for (let a = 0; a < 4; a++) {
      const owner = await account(`owner-${a}`)
      for (let i = 0; i < 3; i++) {
        const queued = await requestRun(
          store.db,
          owner,
          await agent(`A${i}`, owner)
        )
        if (!queued?.ok) throw new Error("not queued")
        runs.push(queued.run.id)
      }
    }
    const executed: string[] = []
    const execute = async (run: RunRow) => {
      executed.push(run.id)
      await sleep(50)
      await complete(run)
    }
    await worker(execute)
    await worker(execute, other.db)
    await until(
      async () => executed.length,
      (n) => n >= runs.length,
      20_000
    )
    await sleep(500)
    expect([...executed].sort()).toEqual([...runs].sort())
  }, 30_000)

  it("one worker holding a run past its lease still ends the run", async () => {
    await setLease(5)
    const queued = await requestRun(
      store.db,
      accountId,
      await agent()
    )
    if (!queued?.ok) throw new Error("not queued")
    // the only worker never finishes the run it took, so its job expires
    // while the run is running
    let attempts = 0
    await worker(async () => {
      attempts++
      await new Promise(() => {})
    })
    const end = await until(
      () => runRow(queued.run.id),
      (r) => r.status === "failed",
      40_000
    )
    expect(end).toEqual({
      status: "failed",
      failure_reason: "service_error",
    })
    // the retry took the run over, and its own lease expired the same way
    expect(attempts).toBe(2)
  }, 60_000)

  it("a run under a live lease is not taken twice", async () => {
    await setLease(20)
    const queued = await requestRun(
      store.db,
      accountId,
      await agent()
    )
    if (!queued?.ok) throw new Error("not queued")
    const attempts: string[] = []
    const execute = async (run: RunRow) => {
      attempts.push(run.id)
      await sleep(12_000)
      await complete(run)
    }
    await worker(execute)
    await worker(execute, other.db)
    const end = await until(
      () => runRow(queued.run.id),
      (r) => r.status === "completed"
    )
    await sleep(2_000)
    expect(end.status).toBe("completed")
    expect(attempts).toEqual([queued.run.id])
  }, 60_000)

  it("a failed run retries once, then fails with its reason", async () => {
    const id = await agent()
    const queued = await requestRun(store.db, accountId, id)
    if (!queued?.ok) throw new Error("not queued")
    let attempts = 0
    await worker(async () => {
      attempts++
      throw new Error("worker fault")
    })
    const failed = await until(
      () => runRow(queued.run.id),
      (r) => r.status === "failed"
    )
    expect(failed).toEqual({
      status: "failed",
      failure_reason: "service_error",
    })
    expect(attempts).toBe(2)
  }, 60_000)

  it("one worker takes several runs at once, up to its concurrency", async () => {
    const ids: string[] = []
    for (const name of ["A", "B", "C"]) {
      const id = await agent(name)
      const requested = await requestRun(
        store.db,
        accountId,
        id,
        { idempotencyKey: name }
      )
      if (!requested?.ok) throw new Error("not queued")
      ids.push(requested.run.id)
    }
    let active = 0
    let peak = 0
    const boss = await openJobQueue(store.db)
    workers.push(boss)
    await workRuns({
      boss,
      db: store.db,
      runsPerFetch: 2,
      execute: async (run) => {
        active++
        peak = Math.max(peak, active)
        await sleep(1500)
        active--
        await complete(run)
      },
    })
    for (const id of ids) {
      const done = await until(
        () => runRow(id),
        (r) => r.status === "completed"
      )
      expect(done.status).toBe("completed")
    }
    // a fetch takes two runs together and never more than its limit
    expect(peak).toBe(2)
  })

  it("a due schedule starts its run through the queue", async () => {
    const id = await agent()
    await setSchedule(store.db, accountId, id, {
      kind: "daily",
      time: "09:00",
    })
    const now = new Date()
    const nine = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      9
    )
    const due =
      nine > now.getTime() ? nine : nine + 86_400_000
    expect(
      await tick(store.db, new Date(due + 60_000))
    ).toBe(1)
    const { rows } = await store.pool.query<{ id: string }>(
      "select id from runs"
    )
    expect(await jobsOf(rows[0].id)).toBe(1)

    await worker(complete)
    const done = await until(
      () => runRow(rows[0].id),
      (r) => r.status === "completed"
    )
    expect(done.status).toBe("completed")
  })
})
