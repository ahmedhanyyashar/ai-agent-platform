import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  DELETE,
  PUT,
} from "@/app/api/v1/agents/[id]/schedule/route"
import { POST as preview } from "@/app/api/v1/schedule/due-times/route"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { createSession } from "@/modules/account"
import { saveAgent, versionsOf } from "@/modules/agents"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await store.close()
  await getDatabase().$client.end()
})

let accountId: string
let cookie: string
let agentId: string

beforeEach(async () => {
  await store.reset()
  const db = getDatabase()
  accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "s",
      email: null,
      timezone: "Europe/Berlin",
    })
  )
  cookie = `session=${await createSession(db, accountId)}`
  const saved = await saveAgent(store.db, accountId, {
    name: "Digest",
    objective: "o",
    instructions: "i",
    outputFormat: "f",
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

function call(
  handler: unknown,
  method: string,
  body?: unknown,
  id = agentId
) {
  return (
    handler as (r: Request, c: unknown) => Promise<Response>
  )(
    new Request("http://localhost/x", {
      method,
      headers: { cookie },
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  )
}

const weekly = {
  kind: "weekly",
  days: [0, 2],
  time: "09:00",
}

describe("schedules", () => {
  it("setting a schedule saves a new version with the account's timezone and returns the next due time", async () => {
    const response = await call(PUT, "PUT", {
      schedule: weekly,
    })
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.version).toBe(2)
    expect(
      new Date(body.nextDue).getTime()
    ).toBeGreaterThan(Date.now())
    const versions = await versionsOf(
      store.db,
      accountId,
      agentId
    )
    expect(JSON.parse(versions[1].schedule)).toEqual({
      ...weekly,
      timezone: "Europe/Berlin",
    })
    expect(versions[0].schedule).toBe('{"kind":"manual"}')
  })

  it("a one-time schedule in the past or a recurrence missing its time is refused and the problem named", async () => {
    const past = await call(PUT, "PUT", {
      schedule: { kind: "once", at: "2020-01-01T10:00" },
    })
    expect(past.status).toBe(400)
    expect(
      (await past.json()).details.problems
    ).toMatchObject([{ field: "at" }])
    const missing = await call(PUT, "PUT", {
      schedule: { kind: "daily" },
    })
    expect(
      (await missing.json()).details.problems
    ).toMatchObject([{ field: "time" }])
    expect(
      (await versionsOf(store.db, accountId, agentId))
        .length
    ).toBe(1)
  })

  it("saving an agent with an invalid schedule is refused and names the schedule", async () => {
    const saved = await saveAgent(store.db, accountId, {
      name: "n",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      schedule: { kind: "once", at: "2020-01-01T10:00" },
    })
    expect(saved).toEqual({
      ok: false,
      reason: "invalid",
      fields: ["schedule"],
      message: "That date and time are in the past.",
    })
  })

  it("clearing the schedule makes the agent manual only", async () => {
    await call(PUT, "PUT", { schedule: weekly })
    const cleared = await call(DELETE, "DELETE")
    expect(cleared.status).toBe(200)
    expect((await cleared.json()).nextDue).toBeNull()
    const versions = await versionsOf(
      store.db,
      accountId,
      agentId
    )
    expect(versions.at(-1)?.schedule).toBe(
      '{"kind":"manual"}'
    )
  })

  it("the next due times are shown before saving, in the account's timezone", async () => {
    const response = await call(preview, "POST", {
      schedule: weekly,
    })
    const body = await response.json()
    expect(body).toMatchObject({
      ok: true,
      timezone: "Europe/Berlin",
    })
    expect(body.times).toHaveLength(5)
    expect(
      (await versionsOf(store.db, accountId, agentId))
        .length
    ).toBe(1)
  })

  it("another account's agent is not found", async () => {
    const other = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "o",
          email: null,
          timezone: "UTC",
        })
    )
    cookie = `session=${await createSession(store.db, other)}`
    expect(
      (await call(PUT, "PUT", { schedule: weekly })).status
    ).toBe(404)
  })
})
