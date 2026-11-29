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
import { deleteAgent, saveAgent } from "@/modules/agents"
import { openThread, streamMessage } from "@/modules/chat"

import { ask } from "../support/chat"
import { testDatabase } from "../support/db"
import { fakeModel } from "../support/model"

const store = await testDatabase()
afterAll(() => store.close())

let accountId: string
let agentId: string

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
    objective: "Summarise the inbox every morning",
    instructions: "Read mail and list what needs a reply",
    outputFormat: "Summary: text",
    skills: [{ app: "github", actions: ["list_issues"] }],
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

const count = async (table: string) =>
  Number(
    (
      await store.pool.query(
        `select count(*) from ${table}`
      )
    ).rows[0].count
  )

describe("chat", () => {
  it("FR-57: opening an agent's chat creates an empty thread once, and another account finds none", async () => {
    expect(
      (await openThread(store.db, accountId, agentId))
        ?.messages
    ).toEqual([])
    await openThread(store.db, accountId, agentId)
    expect(await count("chat_threads")).toBe(1)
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
      await openThread(store.db, other, agentId)
    ).toBeNull()
  })

  it("FR-59, BR-18: a write request is declined and points to running the agent, with no model call and nothing in any app", async () => {
    const provider = fakeModel([
      { text: "should not be used" },
    ])
    const result = await ask(
      { db: store.db, model: provider },
      accountId,
      agentId,
      "Please send a message to the team"
    )
    expect(result).toMatchObject({ ok: true })
    expect(result.ok && result.reply).toContain("Run now")
    expect(provider.calls).toBe(0)
    expect(await count("runs")).toBe(0)
    expect(await count("run_events")).toBe(0)
    expect(
      (
        await openThread(store.db, accountId, agentId)
      )?.messages.map((m) => m.role)
    ).toEqual(["user", "agent"])
  })

  it("FR-58, FR-60: the answer is made from the configuration and the recorded failure of the latest run", async () => {
    await store.pool.query(
      `insert into runs (account_id, agent_id, status, ended_at, failure_reason, failure_explanation)
       values ($1, $2, 'failed', now(), 'service_error', 'A platform service was unavailable during this run.')`,
      [accountId, agentId]
    )
    const provider = fakeModel([
      { text: "It failed because a service was down." },
    ])
    const result = await ask(
      { db: store.db, model: provider },
      accountId,
      agentId,
      "What happened in your last run?"
    )
    expect(result.ok && result.reply).toContain(
      "service was down"
    )
    const prompt = provider.seen[0]
    expect(prompt).toContain(
      "Summarise the inbox every morning"
    )
    expect(prompt).toContain("service_error")
    expect(prompt).toContain(
      "A platform service was unavailable"
    )
  })

  it("IF-8: the answer streams in pieces, is stored whole and is metered once", async () => {
    const model = fakeModel([
      { text: "It has not run yet, so nothing happened." },
    ])
    const streamed = await streamMessage(
      { db: store.db, model },
      accountId,
      agentId,
      "What happened?"
    )
    if (!streamed.ok) throw new Error("not streamed")
    const deltas: string[] = []
    for await (const chunk of streamed.stream) {
      if (chunk.type === "text-delta")
        deltas.push(chunk.delta)
    }
    expect(deltas.length).toBeGreaterThan(1)
    expect(deltas.join("")).toContain(
      "It has not run yet, so nothing happened."
    )
    const thread = await openThread(
      store.db,
      accountId,
      agentId
    )
    expect(thread?.messages.at(-1)?.content).toContain(
      "nothing happened"
    )
    const { rows } = await store.pool.query(
      "select purpose, outcome from model_usage"
    )
    expect(rows).toEqual([
      { purpose: "chat", outcome: "ok" },
    ])
  })

  it("FR-61: an app without a valid connection is named with how to restore it", async () => {
    const provider = fakeModel([
      { text: "I cannot see the issues." },
    ])
    const result = await ask(
      { db: store.db, model: provider },
      accountId,
      agentId,
      "List the open issues"
    )
    expect(result.ok && result.reply).toContain(
      "connection to github is not valid"
    )
    expect(result.ok && result.reply).toContain(
      "Reconnect it on the Apps page"
    )
  })

  it("without a reasoning service the question is kept and the answer is unavailable", async () => {
    expect(
      await ask(
        { db: store.db },
        accountId,
        agentId,
        "What is your objective?"
      )
    ).toEqual({ ok: false, reason: "unavailable" })
    expect(
      (await openThread(store.db, accountId, agentId))
        ?.messages
    ).toHaveLength(1)
  })

  it("deleting the agent removes its thread and messages", async () => {
    await ask(
      { db: store.db },
      accountId,
      agentId,
      "Delete the report"
    )
    await deleteAgent(store.db, accountId, agentId)
    expect(await count("chat_threads")).toBe(0)
    expect(await count("chat_messages")).toBe(0)
  })
})
