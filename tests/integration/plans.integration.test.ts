import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  createAccountWithIdentity,
  setPlanQuotas,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { planFor } from "@/modules/account"
import { saveAgent } from "@/modules/agents"
import { requestRun } from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await setPlanQuotas(store.db, "default", {
    agentsQuota: 3,
    runsQuotaPerMonth: 100,
  })
  await store.close()
})

let accountId: string
let agentId: string

const config = {
  name: "Digest",
  objective: "o",
  instructions: "i",
  outputFormat: "f",
  skills: [],
}

beforeEach(async () => {
  await setPlanQuotas(store.db, "default", {
    agentsQuota: 3,
    runsQuotaPerMonth: 100,
  })
  await store.reset()
  accountId = await withSystem(store.db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "s",
      email: null,
      timezone: "UTC",
    })
  )
  const saved = await saveAgent(store.db, accountId, config)
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

const usage = (now: Date) =>
  withAccount(store.db, accountId, (s) => planFor(s, now))

const request = (now: Date) =>
  requestRun(store.db, accountId, agentId, { now })

async function queued(n: number, at: string) {
  await store.pool.query(
    `insert into runs (account_id, agent_id, status, queued_at)
     select $1, $2, 'completed', $3::timestamptz from generate_series(1, $4)`,
    [accountId, agentId, at, n]
  )
}

describe("usage limits", () => {
  it("FR-68: the plan view shows agents and runs against their quotas", async () => {
    await queued(40, "2030-03-10T00:00:00Z")
    expect(
      await usage(new Date("2030-03-15T00:00:00Z"))
    ).toEqual({
      plan: "default",
      agents: { used: 1, quota: 3 },
      runs: {
        used: 40,
        quota: 100,
        resetsAt: "2030-04-01T00:00:00.000Z",
      },
    })
  })

  it("FR-69: a refused run names the quota and when it resets", async () => {
    await queued(100, "2030-03-10T00:00:00Z")
    const refused = await request(
      new Date("2030-03-15T00:00:00Z")
    )
    expect(refused).toMatchObject({
      ok: false,
      condition: "quota",
    })
    expect(
      refused && !refused.ok && refused.message
    ).toContain("quota of 100")
    expect(
      refused && !refused.ok && refused.message
    ).toContain("2030-04-01")
  })

  it("FR-70: usage starts again when the calendar month changes", async () => {
    await queued(100, "2030-03-31T23:59:00Z")
    expect(
      (await usage(new Date("2030-03-31T23:59:30Z"))).runs
        .used
    ).toBe(100)
    expect(
      (await usage(new Date("2030-04-01T00:00:00Z"))).runs
        .used
    ).toBe(0)
    expect(
      await request(new Date("2030-04-01T00:00:00Z"))
    ).toMatchObject({
      ok: true,
    })
  })

  it("FR-71: a changed quota applies from the next action", async () => {
    await queued(100, "2030-03-10T00:00:00Z")
    const now = new Date("2030-03-15T00:00:00Z")
    expect(await request(now)).toMatchObject({ ok: false })
    await setPlanQuotas(store.db, "default", {
      agentsQuota: 1,
      runsQuotaPerMonth: 101,
    })
    expect(await request(now)).toMatchObject({ ok: true })
    const second = await saveAgent(
      store.db,
      accountId,
      config
    )
    expect(second).toMatchObject({
      ok: false,
      reason: "quota",
      message: expect.stringContaining("agents quota is 1"),
    })
  })
})
