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
import { startDemo } from "@/modules/account"
import type { IdentityProvider } from "@/modules/account"
import { saveAgent } from "@/modules/agents"
import {
  auditTrail,
  completeOperatorSignIn,
  disableApp,
  disabledApps,
  enableApp,
  lookupAccount,
  recordSupportCount,
  resolveOperator,
  serviceView,
} from "@/modules/operations"
import { requestRun } from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await store.pool.query(
    "truncate support_counts, disabled_apps, operator_sessions"
  )
  await store.close()
})

let accountId: string

beforeEach(async () => {
  await store.reset()
  await store.pool.query(
    "truncate support_counts, disabled_apps, operator_sessions"
  )
  accountId = await withSystem(store.db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "s",
      email: "User@Example.com",
      timezone: "UTC",
    })
  )
})

const provider = (email: string, verified = true) =>
  ({
    id: "test",
    name: "Test",
    authorizationUrl: async () => new URL("http://idp"),
    complete: async () => ({
      subject: "op",
      email,
      emailVerified: verified,
    }),
  }) satisfies IdentityProvider

const signIn = (email: string, verified = true) =>
  completeOperatorSignIn({
    db: store.db,
    provider: provider(email, verified),
    callbackUrl: new URL(
      "http://localhost/callback?code=c"
    ),
    checks: { state: "s", nonce: "n", verifier: "v" },
    operators: ["test:ops@example.com"],
  })

describe("operator sign-in", () => {
  it("FR-95: only a listed, verified identity gets a session, which ends after P-21 hours", async () => {
    expect(await signIn("someone@example.com")).toEqual({
      ok: false,
      reason: "not_allowed",
    })
    expect(await signIn("ops@example.com", false)).toEqual({
      ok: false,
      reason: "not_allowed",
    })
    const ok = await signIn("Ops@Example.com")
    expect(ok).toMatchObject({
      ok: true,
      operator: "test:ops@example.com",
    })
    if (!ok.ok) return
    const now = Date.now()
    expect(
      await resolveOperator(
        store.db,
        ok.token,
        new Date(now + 7 * 3_600_000)
      )
    ).toBe("test:ops@example.com")
    expect(
      await resolveOperator(
        store.db,
        ok.token,
        new Date(now + 9 * 3_600_000)
      )
    ).toBeNull()
    expect(
      await resolveOperator(store.db, ok.token)
    ).toBeNull()
  })
})

describe("service view", () => {
  it("FR-72: shares on-time starts, failures by reason and queue depth for a period", async () => {
    const agent = await saveAgent(store.db, accountId, {
      name: "a",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [],
    })
    if (!agent.ok) throw new Error("save")
    const due = "2030-03-10T09:00:00Z"
    await store.pool.query(
      `insert into runs (account_id, agent_id, status, due_at, started_at, ended_at, failure_reason, queued_at)
       values
       ($1, $2, 'completed', $3, $3::timestamptz + interval '5 seconds', $3::timestamptz + interval '1 minute', null, $3),
       ($1, $2, 'completed', $4, $4::timestamptz + interval '10 seconds', $4::timestamptz + interval '1 minute', null, $4),
       ($1, $2, 'failed', $5, $5::timestamptz + interval '5 minutes', $5::timestamptz + interval '6 minutes', 'timed_out', $5),
       ($1, $2, 'cancelled', null, null, $3::timestamptz + interval '1 minute', null, $3)`,
      [
        accountId,
        agent.id,
        due,
        "2030-03-11T09:00:00Z",
        "2030-03-12T09:00:00Z",
      ]
    )
    await store.pool.query(
      "insert into runs (account_id, agent_id, status) values ($1, $2, 'queued')",
      [accountId, agent.id]
    )
    const view = await serviceView(
      store.db,
      new Date("2030-03-01T00:00:00Z"),
      new Date("2030-04-01T00:00:00Z")
    )
    expect(view.scheduled).toBe(3)
    expect(view.onTime).toBe(2)
    expect(view.onTimeShare).toBeCloseTo(2 / 3)
    expect(view.failures).toEqual([
      { reason: "timed_out", count: 1 },
    ])
    expect(view.queueDepth).toBe(1)
  })
})

describe("lookup", () => {
  it("FR-73, BR-28: finds an account by id or address and shows no content", async () => {
    const agent = await saveAgent(store.db, accountId, {
      name: "AGENT-NAME-SENTINEL",
      objective: "OBJECTIVE-SENTINEL",
      instructions: "i",
      outputFormat: "f",
      skills: [],
    })
    if (!agent.ok) throw new Error("save")
    const { rows } = await store.pool.query(
      "insert into runs (account_id, agent_id, status) values ($1, $2, 'completed') returning id",
      [accountId, agent.id]
    )
    await store.pool.query(
      "insert into results (run_id, account_id, sections) values ($1, $2, $3)",
      [
        rows[0].id,
        accountId,
        JSON.stringify({ sections: ["RESULT-SENTINEL"] }),
      ]
    )
    const thread = await store.pool.query(
      "insert into chat_threads (account_id, agent_id) values ($1, $2) returning id",
      [accountId, agent.id]
    )
    await store.pool.query(
      "insert into chat_messages (account_id, thread_id, role, content) values ($1, $2, 'user', 'CHAT-SENTINEL')",
      [accountId, thread.rows[0].id]
    )

    const byAddress = await lookupAccount(
      store.db,
      "user@example.com"
    )
    const byId = await lookupAccount(store.db, accountId)
    expect(byAddress.map((a) => a.id)).toEqual([accountId])
    expect(byId.map((a) => a.id)).toEqual([accountId])
    expect(byId[0]).toMatchObject({
      agents: 1,
      runsByStatus: { completed: 1 },
    })
    const text = JSON.stringify(byId)
    for (const sentinel of [
      "RESULT-SENTINEL",
      "CHAT-SENTINEL",
      "AGENT-NAME-SENTINEL",
      "OBJECTIVE-SENTINEL",
    ]) {
      expect(text).not.toContain(sentinel)
    }
    expect(
      await lookupAccount(store.db, "nobody@example.com")
    ).toEqual([])
  })

  it("BR-28: the operator identity cannot read results, chat or agent configuration", async () => {
    for (const statement of [
      "select * from results",
      "select * from chat_messages",
      "select name from agents",
      "select * from agent_versions",
      "select * from model_usage",
    ]) {
      const client = await store.pool.connect()
      try {
        await client.query("begin")
        await client.query(
          "set local role platform_operator"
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

  it("accounts cannot read operator sessions or write support counts", async () => {
    for (const statement of [
      "select * from operator_sessions",
      "insert into support_counts (open_items, operator) values (1, 'x')",
    ]) {
      const client = await store.pool.connect()
      try {
        await client.query("begin")
        await client.query(
          "set local role platform_account"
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

describe("app disabling", () => {
  it("FR-76: a disabled app makes dependent agents need a connection, audited, until enabled", async () => {
    const agent = await saveAgent(store.db, accountId, {
      name: "a",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [{ app: "github", actions: ["list_issues"] }],
    })
    if (!agent.ok) throw new Error("save")
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: [],
      })
    )
    expect(
      await requestRun(store.db, accountId, agent.id)
    ).toMatchObject({ ok: true })
    await store.pool.query(
      "update runs set status = 'completed'"
    )

    expect(
      await disableApp(store.db, "op", "github", " ")
    ).toEqual({
      ok: false,
      reason: "reason_required",
    })
    expect(
      await disableApp(store.db, "op", "github", "incident")
    ).toEqual({
      ok: true,
    })
    expect(
      await disableApp(store.db, "op", "github", "again")
    ).toEqual({
      ok: false,
      reason: "no_change",
    })
    expect(
      (await disabledApps(store.db)).map((d) => d.app)
    ).toEqual(["github"])
    expect(
      await requestRun(store.db, accountId, agent.id)
    ).toMatchObject({
      ok: false,
      condition: "needs_connection",
    })

    expect(
      await enableApp(store.db, "op", "github", "resolved")
    ).toEqual({
      ok: true,
    })
    expect(
      await requestRun(store.db, accountId, agent.id)
    ).toMatchObject({ ok: true })
    expect(
      (await auditTrail(store.db, { limit: 10 }))
        .map((r) => `${r.action} ${r.target}`)
        .sort()
    ).toEqual(["disable_app github", "enable_app github"])
  })
})

describe("sign-up pause", () => {
  it("FR-91, FR-92, BR-33: above P-17 open items no demo account is made; at P-17 one is", async () => {
    expect(
      await recordSupportCount(store.db, "op", -1)
    ).toEqual({
      ok: false,
    })
    await recordSupportCount(store.db, "op", 21)
    expect(await startDemo(store.db, "1.1.1.1")).toEqual({
      ok: false,
      reason: "signups_paused",
    })
    await recordSupportCount(store.db, "op", 20)
    expect(
      await startDemo(store.db, "1.1.1.1")
    ).toMatchObject({
      ok: true,
    })
    const { rows } = await store.pool.query(
      "select open_items, operator from support_counts order by recorded_at"
    )
    expect(rows).toEqual([
      { open_items: 21, operator: "op" },
      { open_items: 20, operator: "op" },
    ])
    expect(
      (await auditTrail(store.db, { limit: 10 })).map(
        (r) => r.action
      )
    ).toEqual(["support_count", "support_count"])
  })
})
