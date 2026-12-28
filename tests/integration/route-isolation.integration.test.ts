import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest"

import { createSession } from "@/modules/account"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"
import {
  twoAccounts,
  type Tenant,
} from "../support/two-accounts"

const store = await testDatabase()
afterAll(async () => {
  await store.close()
  await getDatabase().$client.end()
})

// Every route of the application, found in the source
// tree so a route added later is covered without editing this file. A route
// is open (no account), an operator route, or an account route; an account
// route must read the session, answer 401 without one, and, when it names a
// resource, answer 404 for another account's resource and change nothing.
const files = import.meta.glob("/src/app/api/**/route.ts")
const sources = import.meta.glob(
  "/src/app/api/**/route.ts",
  {
    query: "?raw",
    import: "default",
    eager: true,
  }
) as Record<string, string>

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"]
const open = (path: string) =>
  path === "/api" ||
  path.startsWith("/api/v1/auth/") ||
  // searches the public guide, which holds no account's data
  path === "/api/guide-search" ||
  path === "/api/v1/operator/sign-out"
const operator = (path: string) =>
  path.startsWith("/api/v1/operator/") && !open(path)

type Route = { file: string; path: string }
const routes: Route[] = Object.keys(files).map((file) => ({
  file,
  path: file
    .replace("/src/app", "")
    .replace(/\/route\.ts$/, "")
    .replace(/^$/, "/api"),
}))
const account = routes.filter(
  (r) => !open(r.path) && !operator(r.path)
)

let a: Tenant
let cookieB: string
let ids: Record<string, string>

beforeAll(async () => {
  await store.reset()
  const both = await twoAccounts(store.db)
  a = both.a
  cookieB = `session=${await createSession(store.db, both.b.accountId)}`
  const one = async (sql: string) =>
    (await store.pool.query(sql, [a.accountId])).rows[0]?.id
  ids = {
    agents: a.agentId,
    runs: a.runId,
    "creation-sessions": await one(
      "select id from creation_sessions where account_id = $1"
    ),
    notifications: await one(
      "select id from notifications where account_id = $1"
    ),
    connections: "seed",
  }
})

const resource = (path: string) =>
  path.split("/")[3] as string

const filled = (path: string) =>
  path
    .replace("[id]", ids[resource(path)] ?? "")
    .replace("[app]", "seed")

async function handlers(route: Route) {
  const exported = (await files[route.file]!()) as Record<
    string,
    unknown
  >
  return methods
    .filter((m) => typeof exported[m] === "function")
    .map(
      (m) =>
        [
          m,
          exported[m] as (
            request: Request,
            context: { params: Promise<object> }
          ) => Promise<Response>,
        ] as const
    )
}

async function call(
  route: Route,
  method: string,
  handler: Awaited<ReturnType<typeof handlers>>[number][1],
  cookie: string | null
) {
  const param = route.path.includes("[app]")
    ? { app: "seed" }
    : { id: ids[resource(route.path)] }
  return handler(
    new Request(`http://localhost${filled(route.path)}`, {
      method,
      headers: {
        ...(cookie ? { cookie } : {}),
        "content-type": "application/json",
      },
      body: method === "GET" ? undefined : "{}",
    }),
    { params: Promise.resolve(param) }
  )
}

// every row of an account, as text, so any change to it shows
async function snapshot() {
  const { rows } = await store.pool.query<{ t: string }>(
    `select table_name as t from information_schema.columns
     where table_schema = 'public' and column_name = 'account_id'`
  )
  const state: Record<string, string> = {}
  for (const { t } of rows) {
    state[t] = (
      await store.pool.query(
        `select coalesce(string_agg(x::text, '|' order by x::text), '') as s
         from "${t}" x where account_id = $1`,
        [a.accountId]
      )
    ).rows[0].s
  }
  return state
}

describe("route table", () => {
  it("every route is classified and every account route reads the session", () => {
    expect(routes.length).toBeGreaterThan(30)
    for (const route of account) {
      expect(
        sources[route.file],
        `${route.path} must read the session`
      ).toContain("requestContext")
    }
    for (const route of routes.filter((r) =>
      operator(r.path)
    )) {
      expect(
        sources[route.file],
        `${route.path} must read the operator session`
      ).toContain("requestOperator")
    }
  })
})

describe.each(account)("isolation of $path", (route) => {
  it("answers 401 without a session", async () => {
    for (const [method, handler] of await handlers(route)) {
      const response = await call(
        route,
        method,
        handler,
        null
      )
      expect(response.status, method).toBe(401)
    }
  })

  it("answers 404 for another account's resource and changes nothing", async () => {
    if (!/\[(id|app)\]/.test(route.path)) return
    const before = await snapshot()
    for (const [method, handler] of await handlers(route)) {
      const response = await call(
        route,
        method,
        handler,
        cookieB
      )
      // deleting or marking something that is not the caller's own is
      // idempotent and touches nothing; every other answer is a refusal
      const idempotent =
        method === "DELETE" || route.path.endsWith("/view")
      expect(
        [400, 404, 503, ...(idempotent ? [200, 204] : [])],
        `${method} answered ${response.status}`
      ).toContain(response.status)
      await response.body?.cancel()
    }
    expect(await snapshot()).toEqual(before)
  })

  it("lists none of another account's data", async () => {
    if (/\[(id|app)\]/.test(route.path)) return
    for (const [method, handler] of await handlers(route)) {
      if (method !== "GET") continue
      const response = await call(
        route,
        method,
        handler,
        cookieB
      )
      if (
        response.headers
          .get("content-type")
          ?.includes("json")
      ) {
        const text = await response.text()
        for (const id of [
          a.accountId,
          a.agentId,
          a.runId,
        ]) {
          expect(text).not.toContain(id)
        }
      } else {
        await response.body?.cancel()
      }
    }
  })
})

describe.each(routes.filter((r) => operator(r.path)))(
  "operator route $path",
  (route) => {
    it("refuses an account session", async () => {
      for (const [method, handler] of await handlers(
        route
      )) {
        const response = await call(
          {
            ...route,
            path: route.path.replace("[id]", a.accountId),
          },
          method,
          handler,
          cookieB
        )
        expect([401, 403, 404]).toContain(response.status)
        await response.body?.cancel()
      }
    })
  }
)
