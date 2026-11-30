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
import { purgeExpired } from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(() => store.close())

const now = new Date("2031-06-30T12:00:00Z")
const daysAgo = (n: number) =>
  new Date(now.getTime() - n * 86_400_000).toISOString()

let accountId: string
let agentId: string
let other: string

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
    name: "a",
    objective: "o",
    instructions: "i",
    outputFormat: "f",
    skills: [],
  })
  if (!saved.ok) throw new Error("save")
  agentId = saved.id
  other = (
    await store.pool.query(
      "insert into agents (account_id, name) select account_id, 'b' from agents limit 1 returning id"
    )
  ).rows[0].id
})

async function run(
  status: string,
  ended: string | null,
  queued: string
) {
  const { rows } = await store.pool.query(
    `insert into runs (account_id, agent_id, status, queued_at, ended_at)
     values ($1, $2, $3, $4, $5) returning id`,
    [
      accountId,
      status === "queued" ? other : agentId,
      "running",
      queued,
      null,
    ]
  )
  const id = rows[0].id as string
  if (status === "completed" || status === "failed") {
    await store.pool.query(
      "insert into run_events (run_id, account_id, sequence, step, outcome, at) values ($1, $2, 1, 's', 'succeeded', $3)",
      [id, accountId, queued]
    )
  }
  if (status === "completed") {
    await store.pool.query(
      "insert into results (run_id, account_id, sections) values ($1, $2, '[]')",
      [id, accountId]
    )
  }
  await store.pool.query(
    "update runs set status = $2, ended_at = $3 where id = $1",
    [id, status, ended]
  )
  return id
}

const count = async (table: string) =>
  Number(
    (
      await store.pool.query(
        `select count(*) from ${table}`
      )
    ).rows[0].count
  )

describe("retention", () => {
  it("BR-20: finished runs older than P-5 go with their events and results; recent and open ones stay", async () => {
    await run("completed", daysAgo(100), daysAgo(100))
    await run("failed", daysAgo(91), daysAgo(91))
    await run("skipped", null, daysAgo(120))
    const recent = await run(
      "completed",
      daysAgo(89),
      daysAgo(89)
    )
    const open = await run("queued", null, daysAgo(200))
    const thread = (
      await store.pool.query(
        "insert into chat_threads (account_id, agent_id) values ($1, $2) returning id",
        [accountId, agentId]
      )
    ).rows[0].id
    for (const created of [daysAgo(95), daysAgo(5)]) {
      await store.pool.query(
        "insert into chat_messages (account_id, thread_id, role, content, created_at) values ($1, $2, 'user', 'm', $3)",
        [accountId, thread, created]
      )
    }

    expect(await purgeExpired(store.db, now)).toMatchObject(
      {
        runs: 3,
        events: 2,
        results: 1,
        messages: 1,
      }
    )
    const left = await store.pool.query(
      "select id from runs order by queued_at"
    )
    expect(left.rows.map((r) => r.id)).toEqual([
      open,
      recent,
    ])
    expect(await count("run_events")).toBe(1)
    expect(await count("results")).toBe(1)
    expect(await count("chat_messages")).toBe(1)
  })

  it("BR-29: unsaved creation sessions older than P-4 expire; saved and recent ones stay", async () => {
    for (const [status, created] of [
      ["clarifying", daysAgo(8)],
      ["draft_ready", daysAgo(30)],
      ["saved", daysAgo(30)],
      ["clarifying", daysAgo(6)],
    ]) {
      await store.pool.query(
        "insert into creation_sessions (account_id, prompt, status, created_at) values ($1, 'p', $2, $3)",
        [accountId, status, created]
      )
    }
    expect(
      (await purgeExpired(store.db, now)).sessions
    ).toBe(2)
    expect(
      (
        await store.pool.query(
          "select status from creation_sessions order by status"
        )
      ).rows.map((r) => r.status)
    ).toEqual(["clarifying", "saved"])
  })

  it("NFR-17: the purge is repeatable, and removes nothing more the second time", async () => {
    await run("completed", daysAgo(100), daysAgo(100))
    await purgeExpired(store.db, now)
    expect(await purgeExpired(store.db, now)).toEqual({
      runs: 0,
      events: 0,
      results: 0,
      messages: 0,
      sessions: 0,
      signIn: { sessions: 0, limits: 0 },
    })
  })

  it("the retention identity cannot read result or chat content or touch other tables", async () => {
    for (const statement of [
      "select sections from results",
      "select content from chat_messages",
      "select prompt from creation_sessions",
      "delete from agents",
      "delete from accounts",
    ]) {
      const client = await store.pool.connect()
      try {
        await client.query("begin")
        await client.query(
          "set local role platform_retention"
        )
        await expect(
          client.query(statement)
        ).rejects.toThrow()
      } finally {
        await client.query("rollback")
        client.release()
      }
    }
  })
})
