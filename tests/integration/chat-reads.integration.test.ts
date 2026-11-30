import { randomBytes } from "node:crypto"
import type { AddressInfo } from "node:net"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { tokenAuthority } from "@/gateway/auth"
import { createGatewayServer } from "@/gateway/server"
import {
  countQueuedRunsSince,
  createAccountWithIdentity,
  listRuns,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { sampleAdapters } from "@/modules/adapters/sample"
import { saveAgent } from "@/modules/agents"
import { openThread } from "@/modules/chat"
import {
  executeClaimedRun,
  requestRun,
} from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

import { ask as askChat } from "../support/chat"
import { testDatabase } from "../support/db"
import { fakeModel, type FakeStep } from "../support/model"
import { claimNext } from "../support/runs"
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
  gateway.close()
  await store.close()
})

const catalog = sampleAdapters.map((adapter) => ({
  adapter,
  available: true,
}))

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
    objective: "Summarise the inbox",
    instructions: "Read mail",
    outputFormat: "Summary: text",
    skills: [
      { app: "mail", actions: ["read_mail", "send_mail"] },
    ],
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

// the worker's side: waits for the read-only run and executes it
async function worker(steps: FakeStep[] | null) {
  for (let i = 0; i < 50; i++) {
    const run = await claimNext(store.db)
    if (run) {
      await executeClaimedRun(store.db, run, {
        workerId: "w1",
        gateway: client,
        log,
        model: steps ? fakeModel(steps) : undefined,
      })
      return run
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error("no run was queued")
}

const ask = (text: string) =>
  askChat(
    { db: store.db, catalog },
    accountId,
    agentId,
    text
  )

describe("chat reads through the worker", () => {
  it("BD-33: a question queues a read-only run with the read actions only, and its answer lands in the thread", async () => {
    const [answered, run] = await Promise.all([
      ask("What is in my inbox?"),
      worker([
        { text: "", actions: [{ name: "mail.read_mail" }] },
        { text: "You have three messages." },
      ]),
    ])
    expect(answered).toEqual({
      ok: true,
      reply: "You have three messages.",
    })
    const { rows } = await store.pool.query(
      "select mode, status, permission_snapshot from runs where id = $1",
      [run.id]
    )
    expect(rows[0]).toEqual({
      mode: "read_only",
      status: "completed",
      permission_snapshot: ["mail.read_mail"],
    })
    const events = await store.pool.query(
      "select step, outcome from run_events where run_id = $1",
      [run.id]
    )
    expect(events.rows.map((e) => e.step)).toContain(
      "mail.read_mail"
    )
    expect(
      (
        await openThread(store.db, accountId, agentId)
      )?.messages.map((m) => m.role)
    ).toEqual(["user", "agent"])
  })

  it("a read-only run is not an agent run: no quota, no list entry, no open-run block, no notification", async () => {
    await Promise.all([
      ask("What is in my inbox?"),
      worker(null),
    ])
    await withAccount(
      store.db,
      accountId,
      async (scope) => {
        expect(
          await countQueuedRunsSince(scope, new Date(0))
        ).toBe(0)
        expect(
          await listRuns(scope, { limit: 10 })
        ).toEqual([])
      }
    )
    expect(
      (
        await store.pool.query(
          "select 1 from notifications"
        )
      ).rowCount
    ).toBe(0)
    expect(
      await requestRun(store.db, accountId, agentId)
    ).toMatchObject({
      ok: true,
    })
  })

  it("a read run that fails answers in the thread with the reason", async () => {
    const [answered] = await Promise.all([
      ask("What is in my inbox?"),
      worker(null),
    ])
    expect(answered).toMatchObject({ ok: true })
    expect(answered.ok && answered.reply).toContain(
      "I could not read from your apps"
    )
  })

  it("an action outside the snapshot, a write, is refused and never performed", async () => {
    await Promise.all([
      ask("What is in my inbox?"),
      worker([
        { text: "", actions: [{ name: "mail.send_mail" }] },
        { text: "I could not send anything." },
      ]),
    ])
    const events = await store.pool.query(
      "select step, outcome from run_events"
    )
    expect(
      events.rows.some(
        (e) =>
          e.step === "mail.send_mail" &&
          e.outcome === "performed"
      )
    ).toBe(false)
  })

  it("a question for an agent with nothing to read from is answered in process", async () => {
    await store.pool.query("delete from runs")
    const github = await saveAgent(store.db, accountId, {
      name: "Issues",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [{ app: "github", actions: ["list_issues"] }],
    })
    if (!github.ok) throw new Error("save")
    const answered = await askChat(
      {
        db: store.db,
        catalog,
        model: fakeModel([{ text: "from configuration" }]),
      },
      accountId,
      github.id,
      "What is your objective?"
    )
    expect(answered.ok && answered.reply).toContain(
      "from configuration"
    )
    expect(
      (await store.pool.query("select 1 from runs"))
        .rowCount
    ).toBe(0)
  })
})
