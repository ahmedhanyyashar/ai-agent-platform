import { randomBytes } from "node:crypto"
import type { AddressInfo } from "node:net"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { GET } from "@/app/api/v1/runs/[id]/stream/route"
import { POST } from "@/app/api/v1/runs/route"
import { tokenAuthority } from "@/gateway/auth"
import { createGatewayServer } from "@/gateway/server"
import { reasonExplanations } from "@/lib/contracts"
import {
  createAccountWithIdentity,
  ensureFirstAgent,
  getRun,
  listRunEvents,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { openJobQueue } from "@/lib/jobs"
import { createLogger } from "@/lib/telemetry"
import { createSession } from "@/modules/account"
import { getDatabase } from "@/server/context"
import { createRunExecutor } from "@/worker/run-executor"
import { workRuns } from "@/worker/run-jobs"

import { canaries } from "../support/canaries"
import { testDatabase } from "../support/db"
import { testVault } from "../support/vault"

const store = await testDatabase()
const lines: string[] = []
const log = createLogger({}, "debug", (line) =>
  lines.push(line)
)
const workerCredential = randomBytes(32)
const gateway = createGatewayServer(log, {
  db: store.db,
  tokens: tokenAuthority(randomBytes(32)),
  workerCredential,
  vault: (await testVault()).gateway,
}).listen(0)
const gatewayUrl = `http://127.0.0.1:${(gateway.address() as AddressInfo).port}`

let skeletonAccountId: string
let skeletonAgentId: string
let cookie: string

// A signed-in account that owns one agent.
beforeEach(async () => {
  lines.length = 0
  await store.reset()
  const db = getDatabase()
  skeletonAccountId = await withSystem(
    db,
    "auth",
    (scope) =>
      createAccountWithIdentity(scope, {
        provider: "test",
        subject: "owner",
        email: null,
        timezone: "UTC",
      })
  )
  skeletonAgentId = (
    await withAccount(db, skeletonAccountId, (scope) =>
      ensureFirstAgent(scope, "No-op agent")
    )
  ).id
  cookie = `session=${await createSession(db, skeletonAccountId)}`
})
afterAll(async () => {
  gateway.close()
  await store.close()
  await getDatabase().$client.end()
})

function request(agentId: string) {
  return POST(
    new Request("http://localhost/api/v1/runs", {
      method: "POST",
      headers: { cookie },
      body: JSON.stringify({ agentId }),
    })
  )
}

// A worker that takes the queued job and stops once its run is done.
async function workOnce(url = gatewayUrl) {
  const db = getDatabase()
  const boss = await openJobQueue(db)
  const { promise, resolve } = Promise.withResolvers<void>()
  await workRuns({
    boss,
    db,
    execute: async (run) => {
      await createRunExecutor({
        db,
        gatewayUrl: url,
        workerCredential:
          workerCredential.toString("base64url"),
        workerId: "test-worker",
        log,
      })(run)
      resolve()
    },
  })
  await promise
  await boss.stop()
}

describe("no-op run", () => {
  it("FR-43: a requested run is claimed, performed through the gateway, journaled and streamed", async () => {
    const created = await request(skeletonAgentId)
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }

    await workOnce()

    const { run, events } = await withAccount(
      getDatabase(),
      skeletonAccountId,
      async (scope) => ({
        run: await getRun(scope, id),
        events: await listRunEvents(scope, id),
      })
    )
    expect(run?.status).toBe("completed")
    expect(
      events.map((e) => [e.sequence, e.step, e.outcome])
    ).toEqual([
      [1, "fake.noop", "started"],
      [2, "fake.noop", "succeeded"],
    ])

    const handled = lines
      .map((line) => JSON.parse(line))
      .find((entry) => entry.message === "action handled")
    expect(handled).toMatchObject({
      runId: id,
      status: "performed",
    })

    const streamed = await GET(
      new Request(
        `http://localhost/api/v1/runs/${id}/stream`,
        { headers: { cookie } }
      ),
      { params: Promise.resolve({ id }) } as never
    )
    const text = await streamed.text()
    expect(text).toContain("id: 1\nevent: run-event")
    expect(text).toContain("id: 2\nevent: run-event")
    expect(text).toContain(
      'event: status\ndata: {"status":"completed"}'
    )
    expect(text).toContain("event: end")

    const resumed = await GET(
      new Request(
        `http://localhost/api/v1/runs/${id}/stream`,
        {
          headers: { cookie, "last-event-id": "1" },
        }
      ),
      { params: Promise.resolve({ id }) } as never
    )
    const rest = await resumed.text()
    expect(rest).not.toContain("id: 1\n")
    expect(rest).toContain("id: 2\n")
  })

  it("refuses a second open run for the same agent", async () => {
    await request(skeletonAgentId)
    expect((await request(skeletonAgentId)).status).toBe(
      409
    )
  })

  it("FR-4: a request without a session is refused", async () => {
    const response = await POST(
      new Request("http://localhost/api/v1/runs", {
        method: "POST",
        body: JSON.stringify({ agentId: skeletonAgentId }),
      })
    )
    expect(response.status).toBe(401)
  })

  it("answers 404 for an unknown agent", async () => {
    const response = await request(crypto.randomUUID())
    expect(response.status).toBe(404)
  })

  it("NFR-15: a failed run shows its reason, explanation and events, and its logs hold no credential", async () => {
    const created = await request(skeletonAgentId)
    const { id } = (await created.json()) as { id: string }
    const requestId = created.headers.get("x-request-id")
    expect(requestId).toBeTruthy()

    // an unreachable gateway whose address carries a credential
    await workOnce(
      `http://user:${canaries().token}@127.0.0.1:1`
    )

    const { run, events } = await withAccount(
      getDatabase(),
      skeletonAccountId,
      async (scope) => ({
        run: await getRun(scope, id),
        events: await listRunEvents(scope, id),
      })
    )
    expect(run?.status).toBe("failed")
    expect(run?.failureReason).toBe("service_error")
    expect(run?.failureExplanation).toBe(
      reasonExplanations.service_error
    )
    expect(events.map((e) => e.outcome)).toEqual(["failed"])

    const entries = lines.map((line) => JSON.parse(line))
    const forRun = entries.filter((e) => e.runId === id)
    expect(forRun.map((e) => e.message)).toEqual(
      expect.arrayContaining([
        "run started",
        "gateway call failed",
        "run finished",
      ])
    )
    expect(
      forRun.find((e) => e.message === "run finished")
    ).toMatchObject({
      reason: "service_error",
      accountId: skeletonAccountId,
    })
    for (const secret of Object.values(canaries())) {
      expect(lines.join("")).not.toContain(secret)
    }
  })
})
