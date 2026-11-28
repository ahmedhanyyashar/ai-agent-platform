import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { POST as answers } from "@/app/api/v1/creation-sessions/[id]/answers/route"
import { POST as retry } from "@/app/api/v1/creation-sessions/[id]/retry/route"
import {
  DELETE,
  GET,
} from "@/app/api/v1/creation-sessions/[id]/route"
import { POST as save } from "@/app/api/v1/creation-sessions/[id]/save/route"
import { POST as start } from "@/app/api/v1/creation-sessions/route"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { createSession } from "@/modules/account"
import {
  fakeProvider,
  type FakeStep,
} from "@/modules/model-gateway"
import { getDatabase } from "@/server/context"
import { setModelProvider } from "@/server/model"

import { testDatabase } from "../support/db"

const store = await testDatabase()
afterAll(async () => {
  setModelProvider(undefined)
  await store.close()
  await getDatabase().$client.end()
})

let cookie: string
beforeEach(async () => {
  await store.reset()
  const db = getDatabase()
  const accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "test",
      subject: "owner",
      email: null,
      timezone: "UTC",
    })
  )
  cookie = `session=${await createSession(db, accountId)}`
})

const question = (n: number): FakeStep => ({
  text: JSON.stringify({
    question: `Question ${n}?`,
    options: ["A", "B"],
  }),
})
const ready: FakeStep = { text: '{"ready":true}' }
const draft = {
  name: "Repository digest",
  description: "Weekly summary",
  objective: "Summarise pull requests",
  instructions: "List merged pull requests",
  outputFormat: "A short list",
  schedule: { kind: "daily", time: "08:00" },
  skills: [
    {
      app: "github",
      actions: ["list_pull_requests", "nope"],
    },
    { app: "calendarx", actions: ["list_events"] },
  ],
  assumptions: ["Public repositories only"],
}
const draftStep: FakeStep = { text: JSON.stringify(draft) }

function call(
  handler: unknown,
  body?: unknown,
  id = "00000000-0000-4000-8000-000000000000",
  authed = true
) {
  const request = new Request("http://localhost/x", {
    method: body === undefined ? "GET" : "POST",
    headers: authed ? { cookie } : {},
    body:
      body === undefined ? undefined : JSON.stringify(body),
  })
  return (
    handler as (r: Request, c: unknown) => Promise<Response>
  )(request, { params: Promise.resolve({ id }) })
}

async function begin(
  steps: FakeStep[],
  prompt = "Summarise my repos"
) {
  const provider = fakeProvider(steps)
  setModelProvider(provider)
  const response = await call(start, { prompt })
  return { provider, response, body: await response.json() }
}

describe("creation", () => {
  it("FR-9, FR-10, NFR-2: a prompt starts a session and asks one question with options, quickly", async () => {
    const began = Date.now()
    const { response, body } = await begin([question(1)])
    expect(Date.now() - began).toBeLessThan(20_000)
    expect(response.status).toBe(201)
    expect(body.status).toBe("clarifying")
    expect(body.question).toEqual({
      text: "Question 1?",
      options: ["A", "B"],
      number: 1,
      of: 5,
    })
  })

  it("FR-11: after the clarification limit the draft is generated and no sixth question is asked", async () => {
    const steps = [1, 2, 3, 4, 5].map(question)
    const { provider, body } = await begin([
      ...steps,
      draftStep,
    ])
    let session = body
    for (let i = 0; i < 5; i++) {
      const next = await call(
        answers,
        { answer: "A" },
        session.id
      )
      session = await next.json()
    }
    expect(session.status).toBe("draft_ready")
    expect(session.question).toBeUndefined()
    expect(provider.calls).toBe(6)
    expect(session.draft.assumptions).toEqual([
      "Public repositories only",
    ])
  })

  it("FR-12, FR-14: the draft keeps catalog skills and names an unsupported app", async () => {
    const { body } = await begin([ready, draftStep])
    expect(body.status).toBe("draft_ready")
    expect(body.draft.skills).toEqual([
      { app: "github", actions: ["list_pull_requests"] },
    ])
    expect(body.draft.unsupportedApps).toEqual([
      "calendarx",
    ])
    expect(body.draft.schedule).toEqual({
      kind: "daily",
      time: "08:00",
    })
  })

  it("FR-12: an invalid draft is never returned", async () => {
    const { body } = await begin([
      ready,
      { text: '{"name":"x"}' },
    ])
    expect(body.status).toBe("failed")
    expect(body.draft).toBeUndefined()
  })

  it("FR-15: a failure keeps the prompt and answers and a retry continues", async () => {
    const { body } = await begin([question(1)])
    // the service goes down while the answer is processed
    setModelProvider(fakeProvider([{ fail: "down" }]))
    const failed = await (
      await call(answers, { answer: "B" }, body.id)
    ).json()
    expect(failed.status).toBe("failed")
    expect(failed.prompt).toBe("Summarise my repos")
    setModelProvider(fakeProvider([ready, draftStep]))
    const again = await (
      await call(retry, {}, body.id)
    ).json()
    expect(again.status).toBe("draft_ready")
    const { rows } = await store.pool.query(
      "select steps from creation_sessions"
    )
    expect(rows[0].steps[0].answer).toBe("B")
  })

  it("FR-16: an account at the agents quota may not start a session", async () => {
    const db = getDatabase()
    const { rows } = await store.pool.query(
      "select account_id from sessions limit 1"
    )
    for (let i = 0; i < 3; i++) {
      await store.pool.query(
        "insert into agents (account_id, name) values ($1, $2)",
        [rows[0].account_id, `a${i}`]
      )
    }
    void db
    const { response, body } = await begin([question(1)])
    expect(response.status).toBe(403)
    expect(body.message).toContain("agents quota")
  })

  it("FR-17: a discarded or expired session no longer exists", async () => {
    const { body } = await begin([question(1)])
    expect(
      (await call(DELETE, undefined, body.id)).status
    ).toBe(204)
    expect(
      (await call(GET, undefined, body.id)).status
    ).toBe(404)
    const { body: second } = await begin([question(1)])
    await store.pool.query(
      "update creation_sessions set created_at = now() - interval '8 days' where id = $1",
      [second.id]
    )
    expect(
      (await call(GET, undefined, second.id)).status
    ).toBe(404)
  })

  it("BR-5, BR-17, FR-18: saving creates the agent and closes the session; an empty field is refused and names itself", async () => {
    const { body } = await begin([ready, draftStep])
    const { rows: before } = await store.pool.query(
      "select count(*)::int as n from agents"
    )
    expect(before[0].n).toBe(0)

    const config = {
      name: "Repository digest",
      objective: "",
      instructions: "List merged pull requests",
      outputFormat: "A short list",
    }
    const refused = await call(save, config, body.id)
    expect(refused.status).toBe(400)
    expect((await refused.json()).details.fields).toEqual([
      "objective",
    ])
    expect(
      (
        await store.pool.query(
          "select count(*)::int as n from agents"
        )
      ).rows[0].n
    ).toBe(0)

    const saved = await call(
      save,
      { ...config, objective: "Summarise pull requests" },
      body.id
    )
    expect(saved.status).toBe(201)
    const { rows } = await store.pool.query(
      "select (select count(*)::int from agents) as agents, (select status from creation_sessions) as session"
    )
    expect(rows[0]).toEqual({ agents: 1, session: "saved" })
    const again = await call(
      save,
      { ...config, objective: "o" },
      body.id
    )
    expect(again.status).toBe(404)
  })

  it("FR-4: refuses requests without a session", async () => {
    setModelProvider(fakeProvider([ready]))
    const response = await call(
      start,
      { prompt: "x" },
      undefined,
      false
    )
    expect(response.status).toBe(401)
  })
})
