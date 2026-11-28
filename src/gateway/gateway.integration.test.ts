import { randomBytes } from "node:crypto"
import { mkdtemp } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest"

import {
  listRunEvents,
  withAccount,
} from "@/lib/data-access"
import { VaultAccessDenied } from "@/lib/secrets"
import { createLocalVault } from "@/lib/secrets/local"
import { createLogger } from "@/lib/telemetry"

import { testDatabase } from "../../tests/support/db"
import {
  twoAccounts,
  type Tenant,
} from "../../tests/support/two-accounts"
import { testVault } from "../../tests/support/vault"
import { tokenAuthority } from "./auth"
import { createGatewayServer } from "./server"

const store = await testDatabase()
const key = randomBytes(32)
let clock = Date.now()
const tokens = tokenAuthority(key, () => clock)
const log = createLogger({}, "error", () => {})
const workerCredential = randomBytes(32)
const server = createGatewayServer(log, {
  db: store.db,
  tokens,
  workerCredential,
  vault: (await testVault()).gateway,
}).listen(0)
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
let a: Tenant
let b: Tenant

beforeAll(async () => {
  await store.reset()
  ;({ a, b } = await twoAccounts(store.db))
  await store.pool.query(
    "update runs set status = 'running', permission_snapshot = '{fake.noop,fake.mutate}'"
  )
})
afterAll(async () => {
  server.close()
  await store.close()
})

const bearer = (value: Buffer) => ({
  authorization: `Bearer ${value.toString("base64url")}`,
})

async function post(
  path: string,
  body: unknown,
  headers: Record<string, string> = bearer(workerCredential)
) {
  const response = await fetch(`${url}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  })
  return {
    status: response.status,
    body: await response.json(),
  }
}

async function token(tenant: Tenant) {
  return (
    await post("/run-tokens", { runId: tenant.runId })
  ).body.runToken as string
}

function act(runToken: string, action: string) {
  return post("/actions", {
    runToken,
    app: "fake",
    action,
    arguments: {},
    idempotencyKey: `k-${Math.random()}`,
  })
}

async function events(tenant: Tenant) {
  const rows = await withAccount(
    store.db,
    tenant.accountId,
    (scope) => listRunEvents(scope, tenant.runId)
  )
  return rows.map((e) => `${e.step}:${e.outcome}`)
}

describe("action gateway", () => {
  it("FR-44: performs a permitted action and journals intent and outcome", async () => {
    const result = await act(await token(a), "noop")
    expect(result.body.status).toBe("performed")
    expect(await events(a)).toEqual([
      "seed:started",
      "fake.noop:started",
      "fake.noop:succeeded",
    ])
  })

  it("BR-3: an action outside the snapshot is refused and recorded", async () => {
    await store.pool.query(
      "update runs set permission_snapshot = '{fake.noop}' where id = $1",
      [b.runId]
    )
    const result = await act(await token(b), "mutate")
    expect(result.body).toMatchObject({ status: "refused" })
    expect(await events(b)).toEqual([
      "seed:started",
      "fake.mutate:refused",
    ])
  })

  it("FR-44: a read-only run may not write, even inside the snapshot", async () => {
    await store.pool.query(
      "update runs set mode = 'read_only', permission_snapshot = '{fake.noop,fake.mutate}' where id = $1",
      [b.runId]
    )
    const t = await token(b)
    expect((await act(t, "mutate")).body.status).toBe(
      "refused"
    )
    expect((await act(t, "noop")).body.status).toBe(
      "performed"
    )
  })

  it("AD-5: an expired, forged or foreign token is refused", async () => {
    const t = await token(a)
    clock += 16 * 60_000
    expect((await act(t, "noop")).body.status).toBe(
      "refused"
    )
    clock -= 16 * 60_000
    expect(
      (await act(`${t.split(".")[0]}.AAAA`, "noop")).body
        .reason
    ).toBe("token signature")
    const foreign = tokens.issue({
      runId: a.runId,
      accountId: b.accountId,
      expiresAt: clock + 60_000,
    })
    expect((await act(foreign, "noop")).body.reason).toBe(
      "run is not active"
    )
  })

  it("AD-5: a token request without the worker credential gets 401 and no token", async () => {
    const none = await post(
      "/run-tokens",
      { runId: a.runId },
      {}
    )
    const wrong = await post(
      "/run-tokens",
      { runId: a.runId },
      bearer(randomBytes(32))
    )
    expect([none.status, wrong.status]).toEqual([401, 401])
    expect(
      JSON.stringify([none.body, wrong.body])
    ).not.toContain("runToken")
  })

  it("AD-5: the web identity cannot read the worker credential", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "vault-"))
    const open = (identity: "connections" | "worker") =>
      createLocalVault({ dir, keyId: "k", identity })
    await expect(
      open("connections").key("worker-credential-1")
    ).rejects.toThrow(VaultAccessDenied)
    expect(
      await open("worker").key("worker-credential-1")
    ).toHaveLength(32)
  })

  it("FR-44: a cancelled run's token is refused and nothing is journaled", async () => {
    const t = await token(a)
    const before = await events(a)
    await store.pool.query(
      "update runs set status = 'cancelled' where id = $1",
      [a.runId]
    )
    expect((await act(t, "noop")).body.reason).toBe(
      "run is not active"
    )
    expect(await events(a)).toEqual(before)
    expect(
      (await post("/run-tokens", { runId: a.runId })).status
    ).toBe(404)
  })

  it("AD-5: the gateway role reads runs and journals events, nothing else", async () => {
    const client = await store.pool.connect()
    try {
      await client.query("begin")
      await client.query("set local role platform_gateway")
      await expect(
        client.query("select 1 from accounts")
      ).rejects.toThrow()
      await client.query("rollback")
      await client.query("begin")
      await client.query("set local role platform_gateway")
      await expect(
        client.query("update runs set status = 'completed'")
      ).rejects.toThrow()
    } finally {
      await client.query("rollback")
      client.release()
    }
  })
})
