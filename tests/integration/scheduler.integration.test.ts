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
  it("FR-35: a due schedule queues one run, and two schedulers at once create no duplicate", async () => {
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

  it("FR-36: a paused agent's due time is a skipped run with its reason", async () => {
    await store.pool.query(
      "update agents set status = 'paused'"
    )
    await tick(store.db, after(1))
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "paused" },
    ])
  })

  it("FR-103: a reached daily cap skips with run_cap_reached", async () => {
    await tick(store.db, after(1), { dailyRunCap: 0 })
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "run_cap_reached" },
    ])
  })

  it("FR-37: a due time past the missed window is recorded missed and never run later", async () => {
    await tick(store.db, after(20))
    expect(await rows()).toMatchObject([
      { status: "skipped", skip_reason: "missed" },
    ])
    await tick(store.db, after(30))
    expect(await rows()).toHaveLength(1)
  })

  it("NFR-5: reconciliation finds no gap, and names a due time that has no run", async () => {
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

describe("timezone change", () => {
  it("FR-6: the schedule moves to the new zone as a new version and the next due time is its local time", async () => {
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
