import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { GET as callback } from "@/app/api/v1/auth/callback/route"
import { POST as demo } from "@/app/api/v1/auth/demo/route"
import { GET as start } from "@/app/api/v1/auth/start/route"
import { parameters } from "@/lib/config"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import {
  createSession,
  limitSignIn,
} from "@/modules/account"
import { purgeExpired } from "@/modules/runs"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await store.close()
  await getDatabase().$client.end()
})
beforeEach(() => store.reset())

const limit = parameters.signInRequestsPerWindow
const windowMs = parameters.signInWindowMinutes * 60_000

// as the trusted proxy (one hop) forwards a visitor's request
const forwarded = { "x-forwarded-for": "203.0.113.9" }

const startRequest = () =>
  start(
    new Request(
      "http://localhost/api/v1/auth/start?provider=none",
      { headers: forwarded }
    )
  )

describe("sign-in rate limit", () => {
  it("NFR-4: the sign-in endpoints answer 429 with Retry-After after the threshold", async () => {
    for (let i = 0; i < limit; i++) {
      expect((await startRequest()).status).toBe(404)
    }
    const refused = await startRequest()
    expect(refused.status).toBe(429)
    const retryAfter = Number(
      refused.headers.get("retry-after")
    )
    expect(retryAfter).toBeGreaterThan(0)
    expect(retryAfter).toBeLessThanOrEqual(windowMs / 1000)
    expect(await refused.json()).toMatchObject({
      reason: "rate_limited",
    })
    // the callback and the demo share the address's count
    expect(
      (
        await callback(
          new Request(
            "http://localhost/api/v1/auth/callback",
            { headers: forwarded }
          )
        )
      ).status
    ).toBe(429)
    expect(
      (
        await demo(
          new Request("http://localhost/api/v1/auth/demo", {
            method: "POST",
            headers: forwarded,
          })
        )
      ).status
    ).toBe(429)
  })

  it("NFR-4: a request without a readable client address is not counted", async () => {
    for (let i = 0; i <= limit; i++) {
      expect(await limitSignIn(store.db, null)).toBeNull()
    }
    expect(
      (
        await store.pool.query(
          "select count(*)::int n from sign_in_limits"
        )
      ).rows[0].n
    ).toBe(0)
  })

  it("NFR-4: the limit resets after its window", async () => {
    const now = new Date()
    for (let i = 0; i < limit; i++) {
      expect(
        await limitSignIn(store.db, "198.51.100.7", now)
      ).toBeNull()
    }
    expect(
      await limitSignIn(store.db, "198.51.100.7", now)
    ).toBe(windowMs / 1000)
    // another address has its own count
    expect(
      await limitSignIn(store.db, "198.51.100.8", now)
    ).toBeNull()
    expect(
      await limitSignIn(
        store.db,
        "198.51.100.7",
        new Date(now.getTime() + windowMs + 1000)
      )
    ).toBeNull()
  })
})

describe("upkeep", () => {
  it("NFR-4: expired sessions and limit rows are gone after one upkeep pass", async () => {
    const accountId = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "s",
          email: null,
          timezone: "UTC",
        })
    )
    for (let i = 0; i < 4; i++) {
      await createSession(store.db, accountId)
    }
    const ids = (
      await store.pool.query<{ id: string }>(
        "select id from sessions order by id"
      )
    ).rows.map((r) => r.id)
    const [live, revoked, idle, old] = ids
    await store.pool.query(
      "update sessions set revoked_at = now() where id = $1",
      [revoked]
    )
    await store.pool.query(
      "update sessions set last_seen_at = now() - interval '8 days' where id = $1",
      [idle]
    )
    await store.pool.query(
      "update sessions set created_at = now() - interval '31 days' where id = $1",
      [old]
    )
    await store.pool.query("delete from operator_sessions")
    await store.pool.query(
      "insert into operator_sessions (id, operator, created_at) values ('op-old', 'o', now() - interval '9 hours'), ('op-live', 'o', now())"
    )
    const now = new Date()
    await limitSignIn(
      store.db,
      "198.51.100.1",
      new Date(now.getTime() - windowMs - 1000)
    )
    await limitSignIn(store.db, "198.51.100.2", now)

    expect(
      (await purgeExpired(store.db, now)).signIn
    ).toEqual({
      sessions: 4,
      limits: 1,
    })
    expect(
      (await store.pool.query("select id from sessions"))
        .rows
    ).toEqual([{ id: live }])
    expect(
      (
        await store.pool.query(
          "select id from operator_sessions"
        )
      ).rows
    ).toEqual([{ id: "op-live" }])
    expect(
      (
        await store.pool.query(
          "select count(*)::int n from sign_in_limits"
        )
      ).rows[0].n
    ).toBe(1)
  })
})
