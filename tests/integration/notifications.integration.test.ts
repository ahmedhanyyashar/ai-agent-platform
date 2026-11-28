import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { GET as list } from "@/app/api/v1/notifications/route"
import {
  createAccountWithIdentity,
  expireConnection,
  recordConnection,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { createSession } from "@/modules/account"
import { saveAgent } from "@/modules/agents"
import {
  markViewed,
  notificationsFor,
} from "@/modules/dashboard"
import {
  claimRun,
  reapStuckRuns,
  requestRun,
} from "@/modules/runs"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await store.close()
  await getDatabase().$client.end()
})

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
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

describe("notifications", () => {
  it("FR-66: a failed run notifies until the run is viewed", async () => {
    await requestRun(store.db, accountId, agentId)
    await claimRun(store.db, "w1")
    await store.pool.query(
      "update runs set lease_expires_at = now() - interval '1 minute'"
    )
    await reapStuckRuns(store.db)
    const before = await notificationsFor(
      store.db,
      accountId
    )
    expect(before.unviewed).toBe(1)
    expect(before.items[0]).toMatchObject({
      kind: "run_failed",
      agentId,
    })
    expect(before.items[0].message).toContain("Digest")
    await markViewed(store.db, accountId, {
      runId: before.items[0].runId!,
    })
    expect(
      (await notificationsFor(store.db, accountId)).unviewed
    ).toBe(0)
  })

  it("FR-28: a rejected connection expires and notifies once, cleared when opened", async () => {
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: [],
      })
    )
    for (let i = 0; i < 2; i++) {
      await withSystem(store.db, "gateway", (scope) =>
        expireConnection(scope, accountId, "github")
      )
    }
    const { items, unviewed } = await notificationsFor(
      store.db,
      accountId
    )
    expect(unviewed).toBe(1)
    expect(items[0]).toMatchObject({
      kind: "connection_lost",
      app: "github",
    })
    await markViewed(store.db, accountId, {
      id: items[0].id,
    })
    expect(
      (await notificationsFor(store.db, accountId)).unviewed
    ).toBe(0)
  })

  it("the list is served over the interface", async () => {
    const cookie = `session=${await createSession(getDatabase(), accountId)}`
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: [],
      })
    )
    await withSystem(store.db, "gateway", (scope) =>
      expireConnection(scope, accountId, "github")
    )
    const response = await (
      list as unknown as (r: Request) => Promise<Response>
    )(
      new Request("http://localhost/api/v1/notifications", {
        headers: { cookie },
      })
    )
    expect((await response.json()).unviewed).toBe(1)
  })
})
