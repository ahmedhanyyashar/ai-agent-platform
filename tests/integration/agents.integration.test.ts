import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import {
  GET as getOne,
  PUT,
} from "@/app/api/v1/agents/[id]/route"
import { GET as getVersions } from "@/app/api/v1/agents/[id]/versions/route"
import {
  GET as list,
  POST,
} from "@/app/api/v1/agents/route"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { createSession } from "@/modules/account"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  await store.close()
  await getDatabase().$client.end()
})

async function signIn(subject: string) {
  const db = getDatabase()
  const accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject,
      email: null,
      timezone: "UTC",
    })
  )
  return `session=${await createSession(db, accountId)}`
}

const config = {
  name: "Weekly digest",
  objective: "Summarise my repositories",
  instructions: "List merged pull requests",
  outputFormat: "A short list",
}

function call(
  handler: (...args: never[]) => Promise<Response>,
  cookie: string | null,
  body?: unknown,
  id?: string
) {
  const request = new Request(
    "http://localhost/api/v1/agents",
    {
      method: body === undefined ? "GET" : "POST",
      headers: cookie ? { cookie } : {},
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    }
  )
  const ctx = { params: Promise.resolve({ id }) }
  return (
    handler as (r: Request, c: unknown) => Promise<Response>
  )(request, ctx)
}

let owner: string
let other: string
beforeEach(async () => {
  await store.reset()
  owner = await signIn("owner")
  other = await signIn("other")
})

async function created() {
  const response = await call(POST, owner, config)
  expect(response.status).toBe(201)
  return (await response.json()) as {
    id: string
    version: number
  }
}

describe("agents", () => {
  it("FR-20: a save creates a version and every earlier version stays readable", async () => {
    const { id, version } = await created()
    expect(version).toBe(1)
    const edited = await call(
      PUT,
      owner,
      {
        ...config,
        objective: "Summarise every repository",
      },
      id
    )
    expect(await edited.json()).toEqual({ id, version: 2 })

    const versions = (await (
      await call(getVersions, owner, undefined, id)
    ).json()) as { version: number; objective: string }[]
    expect(
      versions.map((v) => [v.version, v.objective])
    ).toEqual([
      [1, "Summarise my repositories"],
      [2, "Summarise every repository"],
    ])
    const current = (await (
      await call(getOne, owner, undefined, id)
    ).json()) as { version: number }
    expect(current.version).toBe(2)
  })

  it("FR-21: an empty required field refuses the save and names the field", async () => {
    const response = await call(POST, owner, {
      ...config,
      objective: "  ",
    })
    expect(response.status).toBe(400)
    expect((await response.json()).details.fields).toEqual([
      "objective",
    ])
    const { id } = await created()
    const refused = await call(
      PUT,
      owner,
      { ...config, name: "", outputFormat: "" },
      id
    )
    expect((await refused.json()).details.fields).toEqual([
      "name",
      "outputFormat",
    ])
    const versions = (await (
      await call(getVersions, owner, undefined, id)
    ).json()) as unknown[]
    expect(versions).toHaveLength(1)
  })

  it("FR-19: lists the account's agents only", async () => {
    await created()
    await call(POST, other, { ...config, name: "Other" })
    const mine = (await (
      await call(list, owner, undefined)
    ).json()) as { name: string; version: number }[]
    expect(mine.map((a) => [a.name, a.version])).toEqual([
      ["Weekly digest", 1],
    ])
  })

  it("BR-1: another account cannot read or edit the agent", async () => {
    const { id } = await created()
    expect(
      (await call(getOne, other, undefined, id)).status
    ).toBe(404)
    expect(
      (await call(getVersions, other, undefined, id)).status
    ).toBe(404)
    expect(
      (await call(PUT, other, config, id)).status
    ).toBe(404)
  })

  it("FR-4: refuses a request without a session", async () => {
    expect((await call(list, null, undefined)).status).toBe(
      401
    )
    expect((await call(POST, null, config)).status).toBe(
      401
    )
  })
})
