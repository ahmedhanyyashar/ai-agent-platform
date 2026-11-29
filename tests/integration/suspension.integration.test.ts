import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  completeSignIn,
  resolveSession,
} from "@/modules/account"
import type { IdentityProvider } from "@/modules/account"
import { saveAgent } from "@/modules/agents"
import {
  auditTrail,
  reinstateAccount,
  suspendAccount,
} from "@/modules/operations"
import { requestRun } from "@/modules/runs"

import { testDatabase } from "../support/db"

const store = await testDatabase()
beforeEach(() => store.reset())
afterAll(() => store.close())

const provider: IdentityProvider = {
  id: "test",
  name: "Test",
  authorizationUrl: async () => new URL("http://idp"),
  complete: async () => ({
    subject: "u1",
    email: "u@example.com",
    emailVerified: true,
  }),
}

const signIn = () =>
  completeSignIn({
    db: store.db,
    provider,
    callbackUrl: new URL(
      "http://localhost/callback?code=c"
    ),
    checks: { state: "s", nonce: "n", verifier: "v" },
    timezone: "UTC",
    allowed: ["test:u@example.com"],
  })

async function setup() {
  const first = await signIn()
  if (!first.ok) throw new Error("sign-in")
  const saved = await saveAgent(store.db, first.accountId, {
    name: "a",
    objective: "o",
    instructions: "i",
    outputFormat: "f",
    skills: [],
  })
  if (!saved.ok) throw new Error("save")
  return {
    accountId: first.accountId,
    token: first.token,
    agentId: saved.id,
  }
}

describe("suspension", () => {
  it("FR-74, BR-25, FR-85, FR-8: ends sessions, cancels queued runs, lets a running one finish, refuses sign-in and runs, and audits", async () => {
    const { accountId, token, agentId } = await setup()
    const queued = await requestRun(
      store.db,
      accountId,
      agentId
    )
    expect(queued).toMatchObject({ ok: true })
    const other = await saveAgent(store.db, accountId, {
      name: "b",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [],
    })
    if (!other.ok) throw new Error("save")
    await store.pool.query(
      "insert into runs (account_id, agent_id, status) values ($1, $2, 'running')",
      [accountId, other.id]
    )
    expect(
      await resolveSession(store.db, token)
    ).not.toBeNull()

    expect(
      await suspendAccount(
        store.db,
        "op:ada",
        accountId,
        "abuse report"
      )
    ).toEqual({ ok: true })

    expect(await resolveSession(store.db, token)).toBeNull()
    const { rows } = await store.pool.query(
      "select status, count(*)::int as n from runs group by status"
    )
    expect(
      Object.fromEntries(rows.map((r) => [r.status, r.n]))
    ).toEqual({
      cancelled: 1,
      running: 1,
    })
    expect(await signIn()).toEqual({
      ok: false,
      reason: "suspended",
    })
    expect(
      await requestRun(store.db, accountId, agentId)
    ).toMatchObject({
      ok: false,
      condition: "suspended",
    })
    expect(
      await auditTrail(store.db, { accountId })
    ).toMatchObject([
      {
        operator: "op:ada",
        action: "suspend",
        reason: "abuse report",
      },
    ])
  })

  it("FR-74: reinstating restores sign-in and is audited; a reason is required", async () => {
    const { accountId } = await setup()
    expect(
      await suspendAccount(store.db, "op", accountId, " ")
    ).toEqual({
      ok: false,
      reason: "reason_required",
    })
    await suspendAccount(store.db, "op", accountId, "x")
    expect(
      await suspendAccount(
        store.db,
        "op",
        accountId,
        "again"
      )
    ).toEqual({
      ok: false,
      reason: "no_change",
    })
    expect(
      await reinstateAccount(
        store.db,
        "op",
        accountId,
        "resolved"
      )
    ).toEqual({
      ok: true,
    })
    const again = await signIn()
    expect(again).toMatchObject({ ok: true, accountId })
    expect(
      (await auditTrail(store.db, { accountId }))
        .map((r) => r.action)
        .sort()
    ).toEqual(["reinstate", "suspend"])
  })

  it("the operator identity cannot read results or change audit records", async () => {
    const { accountId } = await setup()
    await suspendAccount(store.db, "op", accountId, "x")
    for (const statement of [
      "update audit_records set reason = 'y'",
      "select * from results",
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
})
