import { randomBytes } from "node:crypto"
import type { AddressInfo } from "node:net"
import { setTimeout as delay } from "node:timers/promises"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  createAccountWithIdentity,
  createRun,
  ensureAgent,
  listRunEvents,
  recordConnection,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { VaultAccessDenied } from "@/lib/secrets"
import { createLogger } from "@/lib/telemetry"

import { canaries } from "../../tests/support/canaries"
import { testDatabase } from "../../tests/support/db"
import { testVault } from "../../tests/support/vault"
import { tokenAuthority } from "./auth"
import { createGatewayServer } from "./server"

const store = await testDatabase()
const vault = await testVault()
const workerCredential = randomBytes(32)
const credential = canaries().token

type Seen = { url: string; authorization: string | null }
let seen: Seen[] = []
let answer: () => Response = () => Response.json([])
let duringPerform: (() => Promise<void>) | undefined
const transport = (async (
  url: string,
  init?: RequestInit
) => {
  seen.push({
    url,
    authorization: new Headers(init?.headers).get(
      "authorization"
    ),
  })
  await duringPerform?.()
  return answer()
}) as unknown as typeof fetch

const server = createGatewayServer(
  createLogger({}, "error", () => {}),
  {
    db: store.db,
    tokens: tokenAuthority(randomBytes(32)),
    workerCredential,
    vault: vault.gateway,
    fetch: transport,
    githubClient: { clientId: "cid", clientSecret: "sec" },
  }
).listen(0)
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
afterAll(async () => {
  server.close()
  await store.close()
})

let accountId: string
let runId: string

async function post(path: string, body: unknown) {
  const response = await fetch(`${url}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${workerCredential.toString("base64url")}`,
    },
    body: JSON.stringify(body),
  })
  return (await response.json()) as Record<string, unknown>
}

async function act(
  action: string,
  args: Record<string, unknown> = {
    repository: "octo/repo",
  }
) {
  const { runToken } = await post("/run-tokens", { runId })
  return post("/actions", {
    runToken,
    app: "github",
    action,
    arguments: args,
    idempotencyKey: `k-${Math.random()}`,
  })
}

async function events() {
  const rows = await withAccount(
    store.db,
    accountId,
    (scope) => listRunEvents(scope, runId)
  )
  return rows.map((e) => `${e.step}:${e.outcome}`)
}

async function connect(
  status: "connected" | "expired" = "connected"
) {
  const connection = await withAccount(
    store.db,
    accountId,
    (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: ["repository.read"],
      })
  )
  await vault.connections.store(connection.id, credential)
  if (status !== "connected") {
    await store.pool.query(
      "update connections set status = $1",
      [status]
    )
  }
}

beforeEach(async () => {
  await store.reset()
  seen = []
  duringPerform = undefined
  answer = () => Response.json([])
  accountId = await withSystem(store.db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "s",
      email: null,
      timezone: "UTC",
    })
  )
  const agentId = crypto.randomUUID()
  runId = (await withAccount(
    store.db,
    accountId,
    async (scope) => {
      await ensureAgent(scope, { id: agentId, name: "a" })
      return createRun(scope, agentId, [
        "github.list_issues",
        "github.comment_on_issue",
      ])
    }
  ))!.id
  await store.pool.query(
    "update runs set status = 'running' where id = $1",
    [runId]
  )
})

describe("adapter perform path", () => {
  it("an action already started finishes and is journaled when its caller disconnects", async () => {
    await connect()
    const client = new AbortController()
    duringPerform = async () => {
      client.abort()
      await delay(200)
    }
    const { runToken } = await post("/run-tokens", {
      runId,
    })
    const sent = await fetch(`${url}/actions`, {
      method: "POST",
      body: JSON.stringify({
        runToken,
        app: "github",
        action: "list_issues",
        arguments: { repository: "octo/repo" },
        idempotencyKey: "k-started",
      }),
      signal: client.signal,
    }).catch(() => "aborted")
    expect(sent).toBe("aborted")
    await delay(500)
    expect(seen).toHaveLength(1)
    expect(await events()).toEqual([
      "github.list_issues:started",
      "github.list_issues:succeeded",
    ])
  })

  it("reads the credential through the gateway identity, calls the app with it and never returns it", async () => {
    answer = () =>
      Response.json([
        {
          number: 1,
          title: "Bug",
          html_url: "https://github.com/o/r/issues/1",
          body: "x",
        },
        {
          number: 2,
          title: "A pull request",
          html_url: "https://github.com/o/r/pull/2",
          pull_request: { url: "https://api.github.com/x" },
        },
      ])
    await connect()
    const result = await act("list_issues")
    expect(result).toEqual({
      status: "performed",
      result: [
        {
          number: 1,
          title: "Bug",
          url: "https://github.com/o/r/issues/1",
        },
      ],
    })
    expect(seen).toEqual([
      {
        url: "https://api.github.com/repos/octo/repo/issues",
        authorization: `Bearer ${credential}`,
      },
    ])
    expect(JSON.stringify(result)).not.toContain(credential)
    expect(await events()).toEqual([
      "github.list_issues:started",
      "github.list_issues:succeeded",
    ])
    await expect(
      vault.worker.read("anything")
    ).rejects.toThrow(VaultAccessDenied)
  })

  it("a rejected credential is connection_invalid, an app refusal app_error, an outage service_error", async () => {
    await connect()
    const outcomes: unknown[] = []
    for (const status of [401, 404, 503]) {
      // a rejected credential expires the connection, so connect again
      await connect()
      answer = () => new Response("{}", { status })
      outcomes.push(await act("list_issues"))
    }
    expect(outcomes).toMatchObject([
      { status: "failed", reason: "connection_invalid" },
      { status: "failed", reason: "app_error" },
      { status: "failed", reason: "service_error" },
    ])
    expect(JSON.stringify(outcomes)).not.toContain(
      credential
    )
    expect(
      (await events()).filter((e) => e.endsWith(":failed"))
    ).toHaveLength(3)
  })

  it("a transient failure of a read is marked repeatable, one of a write with unknown outcome ends as app_error", async () => {
    await connect()
    answer = () => new Response("{}", { status: 503 })
    expect(await act("list_issues")).toMatchObject({
      status: "failed",
      reason: "service_error",
      retryable: true,
    })
    const write = await act("comment_on_issue", {
      repository: "octo/repo",
      number: 1,
      body: "hi",
    })
    expect(write).toMatchObject({
      status: "failed",
      reason: "app_error",
    })
    expect(write.retryable).toBeUndefined()
  })

  it("a missing or expired connection fails with connection_invalid without calling the app", async () => {
    expect(await act("list_issues")).toMatchObject({
      status: "failed",
      reason: "connection_invalid",
    })
    await connect("expired")
    expect(await act("list_issues")).toMatchObject({
      status: "failed",
      reason: "connection_invalid",
    })
    expect(seen).toEqual([])
  })

  it("an action outside the snapshot is refused before any credential is read", async () => {
    await connect()
    const refused = await act("list_pull_requests")
    expect(refused).toMatchObject({ status: "refused" })
    expect(seen).toEqual([])
  })

  it("arguments are checked before the app is called", async () => {
    await connect()
    expect(
      await act("list_issues", { repository: "not a repo" })
    ).toMatchObject({ status: "refused" })
    expect(
      await act("comment_on_issue", { repository: "o/r" })
    ).toMatchObject({ status: "refused" })
    expect(seen).toEqual([])
  })
})

describe("connection expiry", () => {
  it("a rejected credential expires the connection", async () => {
    await connect()
    answer = () => new Response("{}", { status: 401 })
    await act("list_issues")
    const { rows } = await store.pool.query(
      "select status from connections"
    )
    expect(rows[0].status).toBe("expired")
  })
})

describe("revocation at the app", () => {
  it("a connection being disconnected has its grant revoked with the credential, any other is left alone", async () => {
    await connect()
    expect(
      await post("/connections/revoke", {
        accountId,
        app: "github",
      })
    ).toEqual({ revoked: false })
    expect(seen).toEqual([])

    await store.pool.query(
      "update connections set status = 'disconnecting'"
    )
    answer = () => new Response(null, { status: 204 })
    expect(
      await post("/connections/revoke", {
        accountId,
        app: "github",
      })
    ).toEqual({ revoked: true })
    expect(seen).toHaveLength(1)
    expect(seen[0].url).toContain("/applications/cid/grant")
    expect(seen[0].authorization).toBe(
      `Basic ${Buffer.from("cid:sec").toString("base64")}`
    )

    answer = () => new Response("{}", { status: 404 })
    expect(
      await post("/connections/revoke", {
        accountId,
        app: "github",
      })
    ).toEqual({ revoked: false })
  })
})
