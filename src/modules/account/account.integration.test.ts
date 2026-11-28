import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { testDatabase } from "../../../tests/support/db"
import {
  completeSignIn,
  createSession,
  endSession,
  resolveSession,
  revokeSessions,
  validTimezone,
  type IdentityProvider,
} from "./index"

const store = await testDatabase()
beforeEach(() => store.reset())
afterAll(() => store.close())

const checks = { state: "s", nonce: "n", verifier: "v" }
const callback = new URL("http://localhost/callback?code=c")
const allowed = ["test:owner@example.com"]
const day = 24 * 60 * 60 * 1000

function provider(
  profile: Awaited<ReturnType<IdentityProvider["complete"]>>
): IdentityProvider {
  return {
    id: "test",
    name: "Test",
    authorizationUrl: async () => new URL("http://idp"),
    complete: async () => profile,
  }
}

const owner = provider({
  subject: "owner-1",
  email: "Owner@example.com",
  emailVerified: true,
})

function signIn(
  p: IdentityProvider,
  url = callback,
  timezone = "Europe/Berlin"
) {
  return completeSignIn({
    db: store.db,
    provider: p,
    callbackUrl: url,
    checks,
    timezone,
    allowed,
  })
}

async function count(table: string) {
  const { rows } = await store.pool.query(
    `select count(*)::int as n from ${table}`
  )
  return rows[0].n as number
}

describe("sign-in", () => {
  it("FR-1, FR-2: a listed identity gets an account on the default plan with its timezone, and the same account on return", async () => {
    const first = await signIn(owner)
    const again = await signIn(owner)
    expect(first.ok && again.ok).toBe(true)
    if (!first.ok || !again.ok) return
    expect(again.accountId).toBe(first.accountId)
    const { rows } = await store.pool.query(
      "select plan, timezone from accounts"
    )
    expect(rows).toEqual([
      { plan: "default", timezone: "Europe/Berlin" },
    ])
    expect(
      await resolveSession(store.db, first.token)
    ).toEqual({ accountId: first.accountId })
  })

  it("FR-90: an identity outside the allow-list gets no account and no session", async () => {
    const result = await signIn(
      provider({
        subject: "x",
        email: "stranger@example.com",
        emailVerified: true,
      })
    )
    expect(result).toEqual({
      ok: false,
      reason: "not_allowed",
    })
    expect(await count("accounts")).toBe(0)
    expect(await count("sessions")).toBe(0)
  })

  it("FR-90: an unverified address does not match the allow-list", async () => {
    const result = await signIn(
      provider({
        subject: "x",
        email: "owner@example.com",
        emailVerified: false,
      })
    )
    expect(result).toMatchObject({ ok: false })
    expect(await count("accounts")).toBe(0)
  })

  it("FR-5: a cancelled, failed or unreachable sign-in returns the reason and creates no session", async () => {
    const cancelled = await signIn(
      owner,
      new URL(
        "http://localhost/callback?error=access_denied"
      )
    )
    const failed = await signIn({
      ...owner,
      complete: async () => {
        throw new Error("bad state")
      },
    })
    const down = await signIn({
      ...owner,
      complete: async () => {
        throw new TypeError("fetch failed")
      },
    })
    expect([cancelled, failed, down]).toEqual([
      { ok: false, reason: "cancelled" },
      { ok: false, reason: "failed" },
      { ok: false, reason: "provider_unavailable" },
    ])
    expect(await count("sessions")).toBe(0)
  })

  it("FR-3: no table holds a password", async () => {
    const { rows } = await store.pool.query(
      `select column_name from information_schema.columns
       where table_name in ('accounts', 'identities', 'sessions')
         and column_name ilike '%pass%'`
    )
    expect(rows).toEqual([])
  })

  it("FR-2: an unknown timezone falls back to UTC", () => {
    expect(validTimezone("Mars/Base")).toBe("UTC")
    expect(validTimezone(null)).toBe("UTC")
    expect(validTimezone("Asia/Tokyo")).toBe("Asia/Tokyo")
  })
})

describe("sessions", () => {
  async function account() {
    const result = await signIn(owner)
    if (!result.ok) throw new Error("sign-in failed")
    return result
  }

  it("FR-4: sign-out ends the session", async () => {
    const { token } = await account()
    await endSession(store.db, token)
    expect(await resolveSession(store.db, token)).toBeNull()
  })

  it("FR-4: the table stores a hash, not the token", async () => {
    const { token } = await account()
    const { rows } = await store.pool.query(
      "select id from sessions"
    )
    expect(rows[0].id).not.toBe(token)
  })

  it("FR-94: ends after 7 idle days", async () => {
    const { token } = await account()
    const later = new Date(Date.now() + 8 * day)
    expect(
      await resolveSession(store.db, token, later)
    ).toBeNull()
  })

  it("FR-94: activity keeps a session alive until 30 days in total", async () => {
    const { token } = await account()
    for (const days of [6, 12, 18, 24, 29]) {
      expect(
        await resolveSession(
          store.db,
          token,
          new Date(Date.now() + days * day)
        )
      ).not.toBeNull()
    }
    expect(
      await resolveSession(
        store.db,
        token,
        new Date(Date.now() + 31 * day)
      )
    ).toBeNull()
  })

  it("FR-8: revoking an account's sessions ends them all", async () => {
    const { accountId, token } = await account()
    const second = await createSession(store.db, accountId)
    await revokeSessions(store.db, accountId)
    expect(await resolveSession(store.db, token)).toBeNull()
    expect(
      await resolveSession(store.db, second)
    ).toBeNull()
  })

  it("FR-4: an unknown token has no session", async () => {
    expect(
      await resolveSession(store.db, "nope")
    ).toBeNull()
  })
})
