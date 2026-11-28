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
import { summaryFor } from "@/modules/dashboard"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(() => store.close())

let accountId: string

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
})

async function agent(name: string, skills: unknown[] = []) {
  const saved = await saveAgent(store.db, accountId, {
    name,
    objective: "o",
    instructions: "i",
    outputFormat: "f",
    skills,
  })
  if (!saved.ok) throw new Error(saved.reason)
  return saved.id
}

async function run(
  agentId: string,
  status: string,
  extra = "",
  values: unknown[] = []
) {
  const { rows } = await store.pool.query(
    `insert into runs (account_id, agent_id, status, ended_at${extra ? `, ${extra.split("=")[0]}` : ""})
     values ($1, $2, $3, now()${extra ? ", $4" : ""}) returning id`,
    [accountId, agentId, status, ...values]
  )
  return rows[0].id as string
}

describe("dashboard", () => {
  it("FR-65: an account without agents has the empty state", async () => {
    const summary = await summaryFor(store.db, accountId)
    expect(summary.hasAgents).toBe(false)
    expect(summary.counts.scheduledAgents).toBe(0)
  })

  it("FR-62, FR-64, FR-67: counts cover the status window, results and upcoming runs are limited and ordered", async () => {
    const a = await agent("Alpha")
    const now = new Date()
    await run(a, "completed")
    await run(a, "completed")
    await run(a, "skipped")
    // outside the 7 day window
    await store.pool.query(
      `insert into runs (account_id, agent_id, status, queued_at, ended_at)
       values ($1, $2, 'completed', now() - interval '10 days', now())`,
      [accountId, a]
    )
    for (let i = 0; i < 7; i++) {
      // inserted directly: the agents quota would stop a seventh agent
      const { rows } = await store.pool.query(
        `insert into agents (account_id, name, current_version)
         values ($1, $2, 1) returning id`,
        [accountId, `Sched ${i}`]
      )
      await store.pool.query(
        `insert into agent_versions (account_id, agent_id, version, name, objective, instructions, output_format, schedule)
         values ($1, $2, 1, $3, 'o', 'i', 'f', $4)`,
        [
          accountId,
          rows[0].id,
          `Sched ${i}`,
          JSON.stringify({
            kind: "daily",
            time: `0${i + 1}:00`,
            timezone: "UTC",
          }),
        ]
      )
    }
    const summary = await summaryFor(
      store.db,
      accountId,
      now
    )
    expect(summary.counts).toMatchObject({
      completed: 2,
      skipped: 1,
      failed: 0,
      scheduledAgents: 7,
    })
    expect(summary.upcoming).toHaveLength(5)
    const times = summary.upcoming.map((u) => u.dueAt)
    expect([...times].sort()).toEqual(times)
  })

  it("FR-63, NFR-21: every statement of the briefing maps to run records", async () => {
    const a = await agent("Alpha")
    const b = await agent("Beta")
    const done = await run(a, "completed")
    const failed = await run(
      b,
      "failed",
      "failure_explanation=",
      ["The run took longer than the time limit."]
    )
    const { lines } = {
      lines: (await summaryFor(store.db, accountId))
        .briefing,
    }
    expect(lines.map((l) => l.text)).toEqual([
      "1 run completed in the last 24 hours.",
      "1 run failed in the last 24 hours.",
      "Beta failed: The run took longer than the time limit.",
    ])
    expect(lines.map((l) => l.runIds)).toEqual([
      [done],
      [failed],
      [failed],
    ])
    const none = await summaryFor(
      store.db,
      accountId,
      new Date(Date.now() + 3 * 86_400_000)
    )
    expect(none.briefing[0].text).toBe(
      "No runs in the last 24 hours."
    )
  })

  it("attention lists a failed newest run and an agent needing a connection", async () => {
    const needy = await agent("Needy", [
      { app: "github", actions: ["list_issues"] },
    ])
    const b = await agent("Beta")
    await run(b, "completed")
    const failed = await run(b, "failed")
    const { attention } = await summaryFor(
      store.db,
      accountId
    )
    expect(attention).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "needs_connection",
          agentId: needy,
          apps: ["github"],
        }),
        expect.objectContaining({
          kind: "failed",
          runId: failed,
        }),
      ])
    )
  })

  it("NFR-1: the summary of an account with many runs is read in well under a second", async () => {
    const a = await agent("Alpha")
    await store.pool.query(
      `insert into runs (account_id, agent_id, status, queued_at, ended_at)
       select $1, $2, case when g % 5 = 0 then 'failed' else 'skipped' end,
              now() - (g || ' minutes')::interval, now()
       from generate_series(1, 2000) g`,
      [accountId, a]
    )
    const started = performance.now()
    await summaryFor(store.db, accountId)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})
