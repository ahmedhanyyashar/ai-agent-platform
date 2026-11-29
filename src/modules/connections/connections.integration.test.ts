import {
  mkdtemp,
  readdir,
  readFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { loadConfig } from "@/lib/config"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { createLocalVault } from "@/lib/secrets/local"
import { catalog, scopesFor } from "@/modules/adapters"
import { getAgent, saveAgent } from "@/modules/agents"

import { testDatabase } from "../../../tests/support/db"
import {
  completeAuthorization,
  disconnectApp,
  listApps,
  startAuthorization,
  type CatalogEntry,
} from "./index"

const store = await testDatabase()
afterAll(() => store.close())

const env = {
  ...loadConfig("web").env,
  GITHUB_CLIENT_ID: "client-id",
  GITHUB_CLIENT_SECRET: "client-secret",
  SLACK_CLIENT_ID: "client-id",
  SLACK_CLIENT_SECRET: "client-secret",
  NOTION_CLIENT_ID: "client-id",
  NOTION_CLIENT_SECRET: "client-secret",
}
const entries: CatalogEntry[] = catalog(env)
const redirectUri =
  "http://localhost:3000/api/v1/connections/callback"
const credential = "gho_canary_access_token_123"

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

async function vaults() {
  const dir = await mkdtemp(path.join(tmpdir(), "vault-"))
  const open = (identity: "connections" | "gateway") =>
    createLocalVault({ dir, keyId: "test-1", identity })
  return {
    dir,
    connections: open("connections"),
    gateway: open("gateway"),
  }
}

const tokenFetch = (async () =>
  Response.json({
    access_token: credential,
    scope: "public_repo",
  })) as unknown as typeof fetch

function started(actions?: string[]) {
  const result = startAuthorization({
    catalog: entries,
    app: "github",
    actions,
    redirectUri,
  })
  if (!result.ok) throw new Error(result.reason)
  return result
}

function callback(
  state: string,
  query: Record<string, string>
) {
  return new URL(
    `${redirectUri}?${new URLSearchParams({ state, ...query })}`
  )
}

describe("authorization", () => {
  it("FR-26, NFR-10: requests only the scopes the actions need, for every action of every app", () => {
    for (const { adapter } of entries) {
      // a sample app has no authorization and asks for no scope
      if (!adapter.authorization) {
        for (const action of adapter.actions) {
          expect(scopesFor(adapter, [action.id])).toEqual(
            []
          )
        }
        continue
      }
      for (const action of adapter.actions) {
        const result = startAuthorization({
          catalog: entries,
          app: adapter.app,
          actions: [action.id],
          redirectUri,
        })
        if (!result.ok) throw new Error(result.reason)
        const requested = (
          result.url.searchParams.get("scope") ?? ""
        )
          .split(/[ ,]/)
          .filter(Boolean)
          .sort()
        expect(requested).toEqual(
          scopesFor(adapter, [action.id])
        )
      }
    }
  })

  it("FR-26: reading needs no write scope", () => {
    expect(
      started(["list_issues"]).url.searchParams.get("scope")
    ).toBe("")
    expect(
      started(["comment_on_issue"]).url.searchParams.get(
        "scope"
      )
    ).toBe("public_repo")
    expect(started().flow.actions).toEqual([
      "list_pull_requests",
      "list_issues",
    ])
  })

  it("FR-82, BR-19: an approval records a connection and the credential only in the vault", async () => {
    const { dir, connections, gateway } = await vaults()
    const { flow } = started(["list_issues"])
    const result = await completeAuthorization({
      db: store.db,
      vault: connections,
      catalog: entries,
      accountId,
      flow,
      callbackUrl: callback(flow.state, { code: "c" }),
      redirectUri,
      fetch: tokenFetch,
    })
    expect(result).toEqual({ ok: true, app: "github" })

    const apps = await listApps(
      store.db,
      accountId,
      entries
    )
    expect(apps[0]).toMatchObject({
      status: "connected",
      permissions: ["repository.read"],
    })
    expect(JSON.stringify(apps)).not.toContain(credential)

    const { rows } = await store.pool.query(
      "select id, to_jsonb(c)::text as row from connections c"
    )
    expect(rows[0].row).not.toContain(credential)
    expect(await gateway.read(rows[0].id)).toBe(credential)
    for (const file of await readdir(
      path.join(dir, "connections")
    )) {
      expect(
        await readFile(
          path.join(dir, "connections", file),
          "utf8"
        )
      ).not.toContain(credential)
    }
  })

  it("FR-27: a denial creates no connection", async () => {
    const { connections } = await vaults()
    const { flow } = started()
    const result = await completeAuthorization({
      db: store.db,
      vault: connections,
      catalog: entries,
      accountId,
      flow,
      callbackUrl: callback(flow.state, {
        error: "access_denied",
      }),
      redirectUri,
      fetch: tokenFetch,
    })
    expect(result).toEqual({ ok: false, reason: "denied" })
    expect(
      (await listApps(store.db, accountId, entries))[0]
        .status
    ).toBe("not_connected")
  })

  it("FR-27: a wrong state, a refused code and a vault failure create no connection", async () => {
    const { connections } = await vaults()
    const { flow } = started()
    const attempt = (
      state: string,
      fetcher: typeof fetch,
      vault = connections
    ) =>
      completeAuthorization({
        db: store.db,
        vault,
        catalog: entries,
        accountId,
        flow,
        callbackUrl: callback(state, { code: "c" }),
        redirectUri,
        fetch: fetcher,
      })
    const refused = (async () =>
      new Response("{}", {
        status: 400,
      })) as unknown as typeof fetch
    const brokenVault = {
      ...connections,
      store: async () => {
        throw new Error("vault down")
      },
    }
    expect((await attempt("other", tokenFetch)).ok).toBe(
      false
    )
    expect((await attempt(flow.state, refused)).ok).toBe(
      false
    )
    expect(
      (await attempt(flow.state, tokenFetch, brokenVault))
        .ok
    ).toBe(false)
    const { rows } = await store.pool.query(
      "select count(*)::int as n from connections"
    )
    expect(rows[0].n).toBe(0)
  })

  it("FR-25: an app without credentials is listed as unavailable and cannot start", () => {
    const bare = catalog({
      ...env,
      GITHUB_CLIENT_ID: undefined,
      GITHUB_CLIENT_SECRET: undefined,
    })
    expect(bare[0].available).toBe(false)
    expect(
      startAuthorization({
        catalog: bare,
        app: "github",
        redirectUri,
      })
    ).toEqual({ ok: false, reason: "unavailable" })
    expect(
      startAuthorization({
        catalog: entries,
        app: "github",
        actions: ["nope"],
        redirectUri,
      })
    ).toEqual({ ok: false, reason: "unknown_action" })
  })
})

describe("connection lifecycle", () => {
  async function connected() {
    const v = await vaults()
    const flow = started(["list_issues"])
    await completeAuthorization({
      db: store.db,
      vault: v.connections,
      catalog: entries,
      accountId,
      flow: flow.flow,
      callbackUrl: new URL(
        `http://localhost/cb?code=c&state=${flow.flow.state}`
      ),
      redirectUri,
      fetch: tokenFetch,
    })
    return v
  }

  async function agentNeeding() {
    const saved = await saveAgent(store.db, accountId, {
      name: "A",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [{ app: "github", actions: ["list_issues"] }],
    })
    if (!saved.ok) throw new Error(saved.reason)
    return saved.id
  }

  it("FR-29, BR-12: disconnecting destroys the credential and the agent needs a connection", async () => {
    const v = await connected()
    const agentId = await agentNeeding()
    expect(
      (await getAgent(store.db, accountId, agentId))
        ?.needsConnection
    ).toEqual([])
    const id = (
      await store.pool.query("select id from connections")
    ).rows[0].id
    expect(
      await disconnectApp(
        store.db,
        v.connections,
        accountId,
        "github"
      )
    ).toEqual({ revoked: false })
    expect(
      await disconnectApp(
        store.db,
        v.connections,
        accountId,
        "github"
      )
    ).toBeNull()
    const rows = await store.pool.query(
      "select count(*)::int n from connections"
    )
    expect(rows.rows[0].n).toBe(0)
    expect(
      (await getAgent(store.db, accountId, agentId))
        ?.needsConnection
    ).toEqual(["github"])
    await expect(v.gateway.read(id)).rejects.toThrow()
  })

  it("FR-31, FR-32: reauthorizing an expired connection restores it without a second one", async () => {
    const v = await connected()
    const agentId = await agentNeeding()
    await store.pool.query(
      "update connections set status = 'expired'"
    )
    expect(
      (await getAgent(store.db, accountId, agentId))
        ?.needsConnection
    ).toEqual(["github"])
    const flow = started(["list_issues"])
    await completeAuthorization({
      db: store.db,
      vault: v.connections,
      catalog: entries,
      accountId,
      flow: flow.flow,
      callbackUrl: new URL(
        `http://localhost/cb?code=c&state=${flow.flow.state}`
      ),
      redirectUri,
      fetch: tokenFetch,
    })
    expect(
      (await getAgent(store.db, accountId, agentId))
        ?.needsConnection
    ).toEqual([])
    const rows = await store.pool.query(
      "select count(*)::int n from connections"
    )
    expect(rows.rows[0].n).toBe(1)
  })
})
