import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { saveAgent } from "@/modules/agents"
import {
  changeTimezone,
  reconcile,
  setSchedule,
  tick,
} from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(() => store.close())

let accountId: string
let agentId: string

// the next due time of the daily 09:00 schedule, and offsets from it
const due = (() => {
  const now = new Date()
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    9
  )
  return new Date(
    today > now.getTime() ? today : today + 86_400_000
  )
})()
const after = (minutes: number) =>
  new Date(due.getTime() + minutes * 60_000)

const rows = async () =>
  (
    await store.pool.query(
      "select status, skip_reason, due_at from runs order by due_at"
    )
  ).rows

beforeEach(async () => {
  await store.reset()
  accountId = await withSystem(store.db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "s",
      email: null,
      timezone: "UTC",
    })
  )
  const saved = await saveAgent(store.db, accountId, {
    name: "Digest",
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
  await setSchedule(store.db, accountId, agentId, {
    kind: "daily",
    time: "09:00",
  })
})

describe("scheduler", () => {
  it("a due schedule queues one run, and two schedulers at once create no duplicate", async () => {
    const counts = await Promise.all([
      tick(store.db, after(1)),
      tick(store.db, after(1)),
    ])
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1)
    expect(await rows()).toEqual([
      { status: "queued", skip_reason: null, due_at: due },
    ])
    expect(await tick(store.db, after(2))).toBe(0)
  })

  it("a paused agent's due time is a skipped run with its reason", async () => {
    await store.pool.query(
      "update agents set status = 'paused'"
    )
    await tick(store.db, after(1))
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "paused" },
    ])
  })

  it("a reached daily cap skips with run_cap_reached", async () => {
    await tick(store.db, after(1), { dailyRunCap: 0 })
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "run_cap_reached" },
    ])
  })

  it("a due time past the missed window is recorded missed and never run later", async () => {
    await tick(store.db, after(20))
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "missed" },
    ])
    await tick(store.db, after(30))
    expect(await rows()).toHaveLength(1)
  })

  it("reconciliation finds no gap, and names a due time that has no run", async () => {
    await tick(store.db, after(1))
    const now = after(60)
    expect((await reconcile(store.db, now)).gaps).toEqual(
      []
    )
    await store.pool.query("delete from runs")
    const { gaps, expected } = await reconcile(
      store.db,
      now
    )
    expect(expected).toBe(1)
    expect(gaps).toEqual([
      { agentId, dueAt: due.toISOString() },
    ])
  })
})

describe("batched scheduling", () => {
  async function agentOf(owner: string, name: string) {
    const saved = await saveAgent(store.db, owner, {
      name,
      objective: "o",
      instructions: "i",
      outputFormat: "f",
    })
    if (!saved.ok) throw new Error(saved.reason)
    await setSchedule(store.db, owner, saved.id, {
      kind: "daily",
      time: "09:00",
    })
    return saved.id
  }

  it("the agents of several accounts are answered in batches, one run per due time", async () => {
    await agentOf(accountId, "Second")
    await agentOf(accountId, "Third")
    for (const subject of ["a", "b", "c"]) {
      const owner = await withSystem(
        store.db,
        "auth",
        (scope) =>
          createAccountWithIdentity(scope, {
            provider: "test",
            subject,
            email: null,
            timezone: "UTC",
          })
      )
      await agentOf(owner, "Agent")
    }
    // two agents of an account per transaction, two accounts at once
    const answered = await tick(store.db, after(1), {
      agentsPerBatch: 2,
      concurrency: 2,
    })
    expect(answered).toBe(6)
    expect(await rows()).toHaveLength(6)
    const { rows: jobs } = await store.pool.query(
      "select count(*)::int n from pgboss.job where name = 'runs'"
    )
    expect(jobs[0].n).toBe(6)
    // a second tick, and two schedulers at once, add nothing
    const again = await Promise.all([
      tick(store.db, after(1), { agentsPerBatch: 2 }),
      tick(store.db, after(1)),
    ])
    expect(again).toEqual([0, 0])
    expect(await rows()).toHaveLength(6)
  })

  it("the quota of an account stays exact inside one batch", async () => {
    await agentOf(accountId, "Second")
    const { rows: before } = await store.pool.query(
      "select name, runs_quota_per_month q from plans"
    )
    await store.pool.query(
      "update plans set runs_quota_per_month = 1"
    )
    try {
      await tick(store.db, after(1))
    } finally {
      for (const p of before)
        await store.pool.query(
          "update plans set runs_quota_per_month = $2 where name = $1",
          [p.name, p.q]
        )
    }
    const statuses = (await rows())
      .map((r) => r.status)
      .sort()
    expect(statuses).toEqual(["queued", "skipped"])
  })
})

describe("stored next due time", () => {
  const nextDue = async () =>
    (
      await store.pool.query(
        "select next_due_at from agents where id = $1",
        [agentId]
      )
    ).rows[0].next_due_at as Date | null

  it("is set when the schedule is saved, and a manual schedule clears it", async () => {
    expect(await nextDue()).toEqual(due)
    await setSchedule(store.db, accountId, agentId, {
      kind: "manual",
    })
    expect(await nextDue()).toBeNull()
  })

  it("an agent that is not yet due is left alone, and a due one is advanced", async () => {
    expect(await tick(store.db, after(-60))).toBe(0)
    expect(await tick(store.db, after(1))).toBe(1)
    expect(await nextDue()).toEqual(after(24 * 60))
  })

  it("a schedule saved in a zone is due at its local time across a clock change", async () => {
    await changeTimezone(
      store.db,
      accountId,
      "America/New_York"
    )
    // the day before the spring clock change of 2031, 09:00 local is 14:00 UTC
    await store.pool.query(
      "update agents set schedule_cursor = $1, next_due_at = $2",
      ["2031-03-08T00:00:00Z", "2031-03-08T14:00:00Z"]
    )
    expect(
      await tick(store.db, new Date("2031-03-08T14:01:00Z"))
    ).toBe(1)
    // the next day 09:00 local is 13:00 UTC
    expect(await nextDue()).toEqual(
      new Date("2031-03-09T13:00:00Z")
    )
    expect(
      await tick(store.db, new Date("2031-03-09T12:59:00Z"))
    ).toBe(0)
    expect(
      await tick(store.db, new Date("2031-03-09T13:01:00Z"))
    ).toBe(1)
    expect((await rows()).map((r) => r.due_at)).toEqual([
      new Date("2031-03-08T14:00:00Z"),
      new Date("2031-03-09T13:00:00Z"),
    ])
  })
})

describe("timezone change", () => {
  it("the schedule moves to the new zone as a new version and the next due time is its local time", async () => {
    const now = new Date("2030-06-01T00:00:00Z")
    const result = await changeTimezone(
      store.db,
      accountId,
      "America/New_York",
      now
    )
    expect(result).toEqual({
      ok: true,
      nextDue: { [agentId]: "2030-06-01T13:00:00.000Z" },
    })
    const { rows } = await store.pool.query(
      "select schedule from agent_versions where agent_id = $1 order by version desc limit 1",
      [agentId]
    )
    expect(JSON.parse(rows[0].schedule)).toMatchObject({
      timezone: "America/New_York",
    })
    expect(
      await changeTimezone(store.db, accountId, "Mars/Base")
    ).toEqual({ ok: false, reason: "invalid" })
  })
})
