import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { POST as cancelRoute } from "@/app/api/v1/runs/[id]/cancel/route"
import { GET as listRoute } from "@/app/api/v1/runs/route"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { createSession } from "@/modules/account"
import { pauseAgent, saveAgent } from "@/modules/agents"
import {
  cancelRun,
  listRunEntries,
  requestRun,
  setSchedule,
  tick,
} from "@/modules/runs"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"
import { claimNext } from "../support/runs"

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

describe("cancel and list", () => {
  it("a running run is cancelled and keeps its events, a finished one cannot be cancelled", async () => {
    const queued = await requestRun(
      store.db,
      accountId,
      agentId
    )
    if (!queued?.ok) throw new Error("not queued")
    await claimNext(store.db)
    await store.pool.query(
      "insert into run_events (account_id, run_id, sequence, step, outcome) select account_id, id, 1, 's', 'started' from runs"
    )
    expect(
      await cancelRun(store.db, accountId, queued.run.id)
    ).toBe(true)
    const { rows } = await store.pool.query(
      "select status, (select count(*)::int from run_events) as events from runs"
    )
    expect(rows[0]).toEqual({
      status: "cancelled",
      events: 1,
    })
    expect(
      await cancelRun(store.db, accountId, queued.run.id)
    ).toBe(false)
  })

  it("the list filters by status and shows start cause and version, and groups consecutive skips", async () => {
    await requestRun(store.db, accountId, agentId)
    // Half a day from the present, so no due time is ever recent enough
    // at the tick to count as anything but missed.
    const day = 86_400_000
    await setSchedule(store.db, accountId, agentId, {
      kind: "daily",
      time: new Date(Date.now() + day / 2)
        .toISOString()
        .slice(11, 16),
    })
    await pauseAgent(store.db, accountId, agentId)
    const now = new Date(Date.now() + 3 * day)
    await tick(store.db, now)
    const all = await listRunEntries(store.db, accountId)
    expect(
      all.entries.map((e) => [e.status, e.count])
    ).toEqual([
      ["skipped", 3],
      ["cancelled", 1],
    ])
    expect(all.entries[0]).toMatchObject({
      startCause: "scheduled",
      skipReason: "missed",
      agentVersion: 2,
    })
    expect(all.entries[1].startCause).toBe("manual")
    const failed = await listRunEntries(
      store.db,
      accountId,
      {
        status: "failed",
      }
    )
    expect(failed.entries).toEqual([])
  })
})

describe("over the interface", () => {
  it("a run is requested, listed, cancelled and listed as cancelled", async () => {
    const cookie = `session=${await createSession(getDatabase(), accountId)}`
    await requestRun(store.db, accountId, agentId)
    const list = async (query = "") =>
      (
        await (
          await (
            listRoute as unknown as (
              r: Request
            ) => Promise<Response>
          )(
            new Request(
              `http://localhost/api/v1/runs${query}`,
              {
                headers: { cookie },
              }
            )
          )
        ).json()
      ).entries as { id: string; status: string }[]
    const [queued] = await list("?status=queued")
    expect(queued.status).toBe("queued")
    const cancelled = await (
      cancelRoute as unknown as (
        r: Request,
        c: unknown
      ) => Promise<Response>
    )(
      new Request("http://localhost/x", {
        method: "POST",
        headers: { cookie },
      }),
      { params: Promise.resolve({ id: queued.id }) }
    )
    expect(cancelled.status).toBe(204)
    expect(await list("?status=queued")).toEqual([])
    expect((await list("?status=cancelled")).length).toBe(1)
  })
})
