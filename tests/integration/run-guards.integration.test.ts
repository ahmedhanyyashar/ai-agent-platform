import { sql } from "drizzle-orm"
import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  createAccountWithIdentity,
  recordConnection,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { saveAgent } from "@/modules/agents"
import { requestRun } from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(() => store.close())

let accountId: string
let agentId: string

const config = {
  name: "Digest",
  objective: "o",
  instructions: "i",
  outputFormat: "f",
}

async function newAgent(skills: unknown[] = []) {
  const saved = await saveAgent(store.db, accountId, {
    ...config,
    skills,
  })
  if (!saved.ok) throw new Error(saved.reason)
  return saved.id
}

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
  agentId = await newAgent()
})

const request = (id = agentId, key?: string) =>
  requestRun(store.db, accountId, id, {
    idempotencyKey: key,
  })

async function runCount() {
  const { rows } = await store.pool.query(
    "select count(*)::int as n from runs"
  )
  return rows[0].n as number
}

describe("run guards", () => {
  it("FR-41: an active, connected agent with no open run is queued, recording its version and snapshot", async () => {
    const skills = [
      { app: "github", actions: ["list_issues"] },
    ]
    const id = await newAgent(skills)
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: ["repository.read"],
      })
    )
    const result = await request(id)
    expect(result).toMatchObject({ ok: true })
    const { rows } = await store.pool.query(
      "select status, agent_version, permission_snapshot from runs"
    )
    expect(rows[0]).toEqual({
      status: "queued",
      agent_version: 1,
      permission_snapshot: ["github.list_issues"],
    })
  })

  it("FR-84: a paused agent is refused with reason paused", async () => {
    await store.pool.query(
      "update agents set status = 'paused'"
    )
    expect(await request()).toMatchObject({
      ok: false,
      condition: "paused",
    })
    expect(await runCount()).toBe(0)
  })

  it("FR-84: an agent whose app is not connected is refused with needs_connection", async () => {
    const id = await newAgent([
      { app: "github", actions: ["list_issues"] },
    ])
    expect(await request(id)).toMatchObject({
      ok: false,
      condition: "needs_connection",
    })
    await store.pool.query(
      "update connections set status = 'expired'"
    )
    expect(await runCount()).toBe(0)
  })

  it("FR-84: an expired connection counts as not connected", async () => {
    const id = await newAgent([
      { app: "github", actions: ["list_issues"] },
    ])
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: [],
      })
    )
    await store.pool.query(
      "update connections set status = 'expired'"
    )
    expect(await request(id)).toMatchObject({
      condition: "needs_connection",
    })
  })

  it("FR-84: an agent with a queued or running run is refused with run_in_progress", async () => {
    await request()
    expect(await request()).toMatchObject({
      ok: false,
      condition: "run_in_progress",
    })
    expect(await runCount()).toBe(1)
  })

  it("BR-13: an exhausted runs quota refuses, and skipped runs do not count", async () => {
    await store.pool.query(
      `insert into runs (account_id, agent_id, status)
       select $1, $2, 'completed' from generate_series(1, 99)`,
      [accountId, agentId]
    )
    await store.pool.query(
      `insert into runs (account_id, agent_id, status)
       select $1, $2, 'skipped' from generate_series(1, 5)`,
      [accountId, agentId]
    )
    expect(await request()).toMatchObject({ ok: true })
    await store.pool.query(
      "update runs set status = 'completed' where status = 'queued'"
    )
    expect(await request()).toMatchObject({
      ok: false,
      condition: "quota",
    })
  })

  it("BR-13: last month's runs do not count", async () => {
    await store.pool.query(
      `insert into runs (account_id, agent_id, status, queued_at)
       select $1, $2, 'completed', now() - interval '40 days' from generate_series(1, 120)`,
      [accountId, agentId]
    )
    expect(await request()).toMatchObject({ ok: true })
  })

  it("FR-84: a suspended account is refused with reason suspended", async () => {
    await store.pool.query(
      "update accounts set suspended_at = now()"
    )
    expect(await request()).toMatchObject({
      ok: false,
      condition: "suspended",
    })
  })

  it("FR-51, AD-4: a repeated request with the same key returns the same run and counts once", async () => {
    const first = await request(agentId, "key-1")
    const again = await request(agentId, "key-1")
    if (!first?.ok || !again?.ok)
      throw new Error("not queued")
    expect(again.repeated).toBe(true)
    expect(again.run.id).toBe(first.run.id)
    expect(await runCount()).toBe(1)
  })

  it("BR-32: with no cap set every run is allowed; a set cap refuses past it across accounts", async () => {
    const other = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "o2",
          email: null,
          timezone: "UTC",
        })
    )
    const otherAgent = await saveAgent(
      store.db,
      other,
      config
    )
    if (!otherAgent.ok) throw new Error("not saved")
    await requestRun(store.db, other, otherAgent.id, {
      dailyRunCap: 2,
    })
    expect(
      await requestRun(store.db, accountId, agentId, {
        dailyRunCap: null,
      })
    ).toMatchObject({ ok: true })
    await store.pool.query(
      "update runs set status = 'completed'"
    )
    // two runs queued today by two accounts reach a cap of 2
    const next = await newAgent()
    expect(
      await requestRun(store.db, accountId, next, {
        dailyRunCap: 2,
      })
    ).toMatchObject({ ok: false, condition: "run_cap" })
    expect(
      await requestRun(store.db, accountId, next, {
        dailyRunCap: 3,
      })
    ).toMatchObject({ ok: true })
  })

  it("BR-32: the daily count works through the restricted account role, which still cannot read other accounts' runs", async () => {
    const other = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "o3",
          email: null,
          timezone: "UTC",
        })
    )
    const otherAgent = await saveAgent(
      store.db,
      other,
      config
    )
    if (!otherAgent.ok) throw new Error("not saved")
    await requestRun(store.db, other, otherAgent.id)
    await request()
    const seen = await withAccount(
      store.db,
      accountId,
      async (scope) => ({
        role: (
          await scope.tx.execute<{ r: string }>(
            sql`select current_user as r`
          )
        ).rows[0].r,
        today: (
          await scope.tx.execute<{ n: number }>(
            sql`select runs_queued_today() as n`
          )
        ).rows[0].n,
        visible: (
          await scope.tx.execute<{ n: number }>(
            sql`select count(*)::int as n from runs`
          )
        ).rows[0].n,
      })
    )
    expect(seen).toEqual({
      role: "platform_account",
      today: 2,
      visible: 1,
    })
  })

  it("BR-13: concurrent requests for different agents cannot pass the quota together", async () => {
    await store.pool.query(
      `insert into runs (account_id, agent_id, status)
       select $1, $2, 'completed' from generate_series(1, 99)`,
      [accountId, agentId]
    )
    const a = await newAgent()
    const b = await newAgent()
    const results = await Promise.all([
      requestRun(store.db, accountId, a),
      requestRun(store.db, accountId, b),
    ])
    expect(results.filter((r) => r?.ok).length).toBe(1)
  })

  it("BR-1: another account's agent is not found", async () => {
    const other = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "o",
          email: null,
          timezone: "UTC",
        })
    )
    expect(
      await requestRun(store.db, other, agentId)
    ).toBeNull()
  })
})
