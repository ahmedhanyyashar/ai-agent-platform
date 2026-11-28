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
import { createGatewayServer } from "@/gateway/server"
import {
  getRun,
  listRunEvents,
  withAccount,
} from "@/lib/data-access"
import {
  getDatabase,
  skeletonAccountId,
  skeletonAgentId,
} from "@/server/context"
import { claimLoop } from "@/worker/claim-loop"
import { createRunExecutor } from "@/worker/run-executor"

import { testDatabase } from "../support/db"

const store = await testDatabase()
const gateway = createGatewayServer().listen(0)
const gatewayUrl = `http://127.0.0.1:${(gateway.address() as AddressInfo).port}`

beforeEach(() => store.reset())
afterAll(async () => {
  gateway.close()
  await store.close()
  await getDatabase().$client.end()
})

function request(agentId: string) {
  return POST(
    new Request("http://localhost/api/v1/runs", {
      method: "POST",
      body: JSON.stringify({ agentId }),
    })
  )
}

async function workOnce() {
  const stop = new AbortController()
  const db = getDatabase()
  await claimLoop({
    db,
    workerId: "test-worker",
    signal: stop.signal,
    execute: async (run) => {
      await createRunExecutor({
        db,
        gatewayUrl,
        workerId: "test-worker",
      })(run)
      stop.abort()
    },
  })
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

    const streamed = await GET(
      new Request(
        `http://localhost/api/v1/runs/${id}/stream`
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
          headers: { "last-event-id": "1" },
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

  it("answers 404 for an unknown agent", async () => {
    const response = await request(crypto.randomUUID())
    expect(response.status).toBe(404)
  })
})
