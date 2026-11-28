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
import {
  deleteAgent,
  pauseAgent,
  resumeAgent,
  saveAgent,
} from "@/modules/agents"
import {
  requestRun,
  setSchedule,
  tick,
} from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(() => store.close())

let accountId: string
let agentId: string

const count = async (table: string) =>
  Number(
    (
      await store.pool.query(
        `select count(*) from ${table}`
      )
    ).rows[0].count
  )
const statuses = async () =>
  (
    await store.pool.query(
      "select status from runs order by queued_at"
    )
  ).rows.map((r) => r.status)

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
})

describe("pause, resume and delete", () => {
  it("FR-85: pausing cancels the queued run, and a run in progress finishes", async () => {
    await requestRun(store.db, accountId, agentId)
    await pauseAgent(store.db, accountId, agentId)
    expect(await statuses()).toEqual(["cancelled"])
    await resumeAgent(store.db, accountId, agentId)
    await requestRun(store.db, accountId, agentId)
    await store.pool.query(
      "update runs set status = 'running' where status = 'queued'"
    )
    await pauseAgent(store.db, accountId, agentId)
    expect(await statuses()).toEqual([
      "cancelled",
      "running",
    ])
  })

  it("FR-23: resuming makes up no due time of the paused period", async () => {
    await setSchedule(store.db, accountId, agentId, {
      kind: "daily",
      time: "09:00",
    })
    const at = (days: number, minutes = 0) =>
      new Date(
        Date.now() + days * 86_400_000 + minutes * 60_000
      )
    await pauseAgent(store.db, accountId, agentId, at(0))
    await resumeAgent(store.db, accountId, agentId, at(3))
    expect(await tick(store.db, at(3))).toBe(0)
    expect(await count("runs")).toBe(0)
  })

  it("FR-24: deleting removes the agent, runs, events and versions, and another account's agent is not found", async () => {
    await requestRun(store.db, accountId, agentId)
    await store.pool.query(
      "insert into run_events (account_id, run_id, sequence, step, outcome) select account_id, id, 1, 's', 'started' from runs"
    )
    await store.pool.query(
      "insert into results (account_id, run_id, sections, \"references\") select account_id, id, '[]', '[]' from runs"
    )
    const other = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "t",
          email: null,
          timezone: "UTC",
        })
    )
    expect(
      await deleteAgent(store.db, other, agentId)
    ).toBe(false)
    expect(await count("agents")).toBe(1)
    expect(
      await deleteAgent(store.db, accountId, agentId)
    ).toBe(true)
    for (const t of [
      "agents",
      "agent_versions",
      "runs",
      "run_events",
      "results",
    ]) {
      expect(await count(t)).toBe(0)
    }
  })
})
