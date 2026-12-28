import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"
import { z } from "zod"

import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"

import { canaries } from "../../../tests/support/canaries"
import { testDatabase } from "../../../tests/support/db"
import { fakeModel } from "../../../tests/support/model"
import { generate } from "./index"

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

const base = () => ({
  purpose: "draft",
  accountId,
  messages: [{ role: "user" as const, content: "hello" }],
  timeoutMs: 100,
})

async function usage() {
  const { rows } = await store.pool.query(
    "select outcome, input_tokens + output_tokens as tokens from model_usage order by at, id"
  )
  return rows.map((r) => [r.outcome, r.tokens])
}

describe("model gateway", () => {
  it("a call returns usage and writes a usage record", async () => {
    const provider = fakeModel([{ text: "hi", tokens: 5 }])
    const result = await generate(
      { db: store.db, model: provider },
      base()
    )
    expect(result).toMatchObject({
      ok: true,
      reply: { text: "hi", usage: { inputTokens: 5 } },
    })
    expect(await usage()).toEqual([["ok", 10]])
  })

  it("a timeout is retried, then reported as transient", async () => {
    const provider = fakeModel([
      { text: "late", delayMs: 500 },
    ])
    const result = await generate(
      { db: store.db, model: provider },
      base()
    )
    expect(result).toEqual({
      ok: false,
      reason: "transient",
    })
    expect(provider.calls).toBe(2)
    expect(await usage()).toEqual([
      ["transient", 0],
      ["transient", 0],
    ])
  })

  it("a failed first attempt recovers on the retry", async () => {
    const provider = fakeModel([
      { fail: "unavailable" },
      { text: "ok" },
    ])
    const write = vi.spyOn(process.stdout, "write")
    const result = await generate(
      { db: store.db, model: provider },
      base()
    )
    expect(result.ok).toBe(true)
    const logged = write.mock.calls.join("")
    write.mockRestore()
    expect(logged).toContain("model call failed")
    expect(logged).not.toContain("unavailable")
    expect((await usage()).map(([o]) => o)).toEqual([
      "transient",
      "ok",
    ])
  })

  it("unparseable output is retried, then reported as invalid", async () => {
    const provider = fakeModel([{ text: "not json" }])
    const result = await generate(
      { db: store.db, model: provider },
      { ...base(), expect: z.object({ a: z.number() }) }
    )
    expect(result).toEqual({
      ok: false,
      reason: "invalid_output",
    })
    expect(provider.calls).toBe(2)

    const good = fakeModel([
      { text: "nope" },
      { text: '{"a":1}' },
    ])
    expect(
      await generate(
        { db: store.db, model: good },
        { ...base(), expect: z.object({ a: z.number() }) }
      )
    ).toMatchObject({ ok: true, parsed: { a: 1 } })
  })

  it("a spent budget stops the call before it is made", async () => {
    const provider = fakeModel([{ text: "x", tokens: 60 }])
    const budget = {
      runTokens: 100,
      accountDailyTokens: 1_000,
    }
    const runId = crypto.randomUUID()
    const first = await generate(
      { db: store.db, model: provider },
      { ...base(), runId, budget }
    )
    expect(first.ok).toBe(true)
    const second = await generate(
      { db: store.db, model: provider },
      { ...base(), runId, budget }
    )
    expect(second).toEqual({ ok: false, reason: "budget" })
    expect(provider.calls).toBe(1)
    expect((await usage()).map(([o]) => o)).toEqual([
      "ok",
      "budget",
    ])
  })

  it("the account's daily budget stops calls across runs", async () => {
    const provider = fakeModel([{ text: "x", tokens: 60 }])
    const budget = {
      runTokens: 1_000,
      accountDailyTokens: 100,
    }
    await generate(
      { db: store.db, model: provider },
      { ...base(), budget }
    )
    const next = await generate(
      { db: store.db, model: provider },
      { ...base(), budget }
    )
    expect(next).toEqual({ ok: false, reason: "budget" })
  })

  it("known secrets and credential shapes are redacted from prompts", async () => {
    const provider = fakeModel([{ text: "ok" }])
    await generate(
      { db: store.db, model: provider },
      {
        ...base(),
        messages: [
          {
            role: "user",
            content: `use ${canaries().password} and ${canaries().bearer} and ${canaries().token}`,
          },
        ],
        secrets: [canaries().password],
      }
    )
    const sent = provider.seen.join("")
    for (const secret of Object.values(canaries())) {
      if (secret === canaries().content) continue
      expect(sent).not.toContain(secret)
    }
  })

  it("usage records hold no prompt or reply", async () => {
    await generate(
      {
        db: store.db,
        model: fakeModel([{ text: "reply text" }]),
      },
      base()
    )
    const { rows } = await store.pool.query(
      "select to_jsonb(u)::text as row from model_usage u"
    )
    expect(rows[0].row).not.toContain("hello")
    expect(rows[0].row).not.toContain("reply text")
  })
})
