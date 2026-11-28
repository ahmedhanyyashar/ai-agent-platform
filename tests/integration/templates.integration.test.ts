import { randomBytes } from "node:crypto"
import type { AddressInfo } from "node:net"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { POST as start } from "@/app/api/v1/creation-sessions/route"
import { tokenAuthority } from "@/gateway/auth"
import { createGatewayServer } from "@/gateway/server"
import {
  getResult,
  getRun,
  withAccount,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { startDemo } from "@/modules/account"
import { saveAgent } from "@/modules/agents"
import { templates } from "@/modules/creation"
import { fakeProvider } from "@/modules/model-gateway"
import {
  claimRun,
  executeClaimedRun,
  parseOutputFormat,
  requestRun,
} from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"
import { getDatabase } from "@/server/context"
import { setModelProvider } from "@/server/model"

import { testDatabase } from "../support/db"
import { testVault } from "../support/vault"

const store = await testDatabase()
const workerCredential = randomBytes(32)
const log = createLogger({}, "error", () => {})
const gateway = createGatewayServer(log, {
  db: store.db,
  tokens: tokenAuthority(randomBytes(32)),
  workerCredential,
  vault: (await testVault()).gateway,
}).listen(0)
const client = createGatewayClient(
  `http://127.0.0.1:${(gateway.address() as AddressInfo).port}`,
  workerCredential.toString("base64url")
)
afterAll(async () => {
  setModelProvider(undefined)
  gateway.close()
  await store.close()
  await getDatabase().$client.end()
})
beforeEach(() => store.reset())

// An answer in the shape of an output format: every section filled.
function answerFor(format: string) {
  const answer: Record<string, unknown> = {}
  for (const { name, type } of parseOutputFormat(format)
    .sections) {
    answer[name] =
      type === "list"
        ? ["one", "two"]
        : type === "table"
          ? { columns: ["a"], rows: [["1"]] }
          : type === "links"
            ? [{ title: "t", url: "https://example.com/t" }]
            : `${name} text`
  }
  return JSON.stringify(answer)
}

describe("templates", () => {
  it("FR-96, D-21: four templates are offered", () => {
    expect(templates.map((t) => t.name)).toEqual([
      "Inbox digest",
      "Meeting notes",
      "Channel digest",
      "Weekly report",
    ])
  })

  it.each(templates)(
    "FR-96: choosing $name starts a creation session with its prompt and a draft on sample apps",
    async (template) => {
      const demo = await startDemo(
        store.db,
        "198.51.100.20"
      )
      if (!demo.ok) throw new Error(demo.reason)
      setModelProvider(
        fakeProvider([
          { text: '{"ready":true}' },
          { text: JSON.stringify(template.reference) },
        ])
      )
      const response = await start(
        new Request(
          "http://localhost/api/v1/creation-sessions",
          {
            method: "POST",
            headers: { cookie: `session=${demo.token}` },
            body: JSON.stringify({
              prompt: template.prompt,
            }),
          }
        )
      )
      const session = await response.json()
      expect(session).toMatchObject({
        prompt: template.prompt,
        status: "draft_ready",
      })
      expect(session.draft.skills).toEqual(
        template.reference.skills
      )
      expect(session.draft.unsupportedApps).toEqual([])
    }
  )

  it.each(templates)(
    "FR-97: an agent from $name, saved and run on the sample workspace, completes with a result in its output format",
    async (template) => {
      const demo = await startDemo(
        store.db,
        "198.51.100.21"
      )
      if (!demo.ok) throw new Error(demo.reason)
      const saved = await saveAgent(
        store.db,
        demo.accountId,
        template.reference
      )
      if (!saved.ok) throw new Error(saved.reason)
      expect(
        await requestRun(store.db, demo.accountId, saved.id)
      ).toMatchObject({ ok: true })
      const run = await claimRun(store.db, "w1")
      const actions = template.reference.skills.flatMap(
        (s) =>
          s.actions.map((a) => ({
            name: `${s.app}.${a}`,
            arguments: { id: "d1", title: template.name },
          }))
      )
      await executeClaimedRun(store.db, run!, {
        workerId: "w1",
        gateway: client,
        log,
        provider: fakeProvider([
          { text: "", actions },
          {
            text: answerFor(
              template.reference.outputFormat
            ),
          },
        ]),
      })
      await withAccount(
        store.db,
        demo.accountId,
        async (scope) => {
          expect(
            (await getRun(scope, run!.id))?.status
          ).toBe("completed")
          expect(
            (await getResult(scope, run!.id))?.sections.map(
              (s) => (s as { name: string }).name
            )
          ).toEqual(
            parseOutputFormat(
              template.reference.outputFormat
            ).sections.map((s) => s.name)
          )
        }
      )
    }
  )
})
