import { randomBytes } from "node:crypto"
import type { AddressInfo } from "node:net"

import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import { POST as demo } from "@/app/api/v1/auth/demo/route"
import { GET as startConnection } from "@/app/api/v1/connections/start/route"
import { tokenAuthority } from "@/gateway/auth"
import { createGatewayServer } from "@/gateway/server"
import {
  getResult,
  getRun,
  listRunEvents,
  withAccount,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { resolveSession } from "@/modules/account"
import { catalog } from "@/modules/adapters"
import { saveAgent } from "@/modules/agents"
import { listApps } from "@/modules/connections"
import { validateDraft } from "@/modules/creation"
import { demoModel, demoNote } from "@/modules/demo-model"
import {
  executeClaimedRun,
  requestRun,
} from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"
import { getDatabase } from "@/server/context"

import { testDatabase } from "../support/db"
import { fakeModel } from "../support/model"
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
  await getDatabase().$client.end()
})

beforeEach(() => store.reset())

// Try the demo, as a visitor's browser would.
async function startDemoSession(address?: string) {
  const response = await demo(
    new Request("http://localhost/api/v1/auth/demo", {
      method: "POST",
      headers: address
        ? { "x-forwarded-for": address }
        : {},
    })
  )
  const cookie = response.headers
    .getSetCookie()
    .find((c) => c.startsWith("session="))!
    .split(";")[0]
  const token = cookie.slice("session=".length)
  const session = await resolveSession(store.db, token)
  return { response, cookie, accountId: session!.accountId }
}

describe("sample workspace and demo accounts", () => {
  it("a new demo account has the sample agents, their runs and the notification of the failed run", async () => {
    const { accountId } = await startDemoSession()
    const q = async (sql: string) =>
      (await store.pool.query(sql, [accountId])).rows[0].n
    expect(
      await q(
        "select count(*)::int n from agents where account_id = $1"
      )
    ).toBe(3)
    expect(
      await q(
        "select count(*)::int n from runs where account_id = $1 and status = 'completed'"
      )
    ).toBe(3)
    expect(
      await q(
        "select count(*)::int n from runs where account_id = $1 and status = 'failed'"
      )
    ).toBe(1)
    expect(
      await q(
        "select count(*)::int n from runs where account_id = $1 and status in ('queued', 'running')"
      )
    ).toBe(0)
    expect(
      await q(
        "select count(*)::int n from notifications where account_id = $1"
      )
    ).toBe(1)
    expect(
      await q(
        "select count(*)::int n from results where account_id = $1"
      )
    ).toBe(3)
  })

  it("Try the demo makes a throwaway account with no identity and signs the visitor in", async () => {
    const { response, accountId } = await startDemoSession()
    expect(response.status).toBe(303)
    const { rows } = await store.pool.query(
      "select demo, (select count(*)::int from identities) as identities from accounts where id = $1",
      [accountId]
    )
    expect(rows[0]).toEqual({ demo: true, identities: 0 })
  })

  it("every account's catalog lists the sample apps as connected with their actions", async () => {
    const { accountId } = await startDemoSession()
    const apps = await listApps(
      store.db,
      accountId,
      catalog()
    )
    const sample = apps.filter((a) => a.sample)
    expect(sample.map((a) => [a.app, a.status])).toEqual([
      ["mail", "connected"],
      ["documents", "connected"],
      ["chat", "connected"],
    ])
    expect(sample[0].actions.map((a) => a.id)).toEqual([
      "read_mail",
      "send_mail",
    ])
  })

  it("a demo account cannot start a connection to a real app", async () => {
    const { cookie, accountId } = await startDemoSession()
    const response = await startConnection(
      new Request(
        "http://localhost/api/v1/connections/start?app=github",
        { headers: { cookie } }
      )
    )
    expect(response.headers.get("location")).toContain(
      "failed=demo"
    )
    expect(
      (await listApps(store.db, accountId, catalog())).find(
        (a) => a.app === "github"
      )?.status
    ).toBe("not_connected")
    const { rows } = await store.pool.query(
      "select count(*)::int as n from connections"
    )
    expect(rows[0].n).toBe(0)
  })

  it("a draft keeps skills on sample apps", () => {
    const draft = validateDraft(
      {
        name: "n",
        description: "",
        objective: "o",
        instructions: "i",
        outputFormat: "f",
        schedule: { kind: "manual" },
        skills: [
          { app: "mail", actions: ["read_mail", "nope"] },
        ],
        assumptions: [],
        unsupportedApps: [],
      },
      catalog()
    )
    expect(draft.skills).toEqual([
      { app: "mail", actions: ["read_mail"] },
    ])
  })

  it("a demo visitor's agent runs on a sample app with no connection and completes with a result", async () => {
    const { accountId } = await startDemoSession()
    const saved = await saveAgent(store.db, accountId, {
      name: "Inbox digest",
      objective: "Summarise the inbox",
      instructions: "Read the mail and summarise it",
      outputFormat: "Summary: text",
      skills: [{ app: "mail", actions: ["read_mail"] }],
    })
    if (!saved.ok) throw new Error(saved.reason)
    const queued = await requestRun(
      store.db,
      accountId,
      saved.id
    )
    expect(queued).toMatchObject({ ok: true })
    const run = await claimNext(store.db)
    await executeClaimedRun(store.db, run!, {
      workerId: "w1",
      gateway: client,
      log,
      model: fakeModel([
        { text: "", actions: [{ name: "mail.read_mail" }] },
        {
          text: JSON.stringify({
            Summary: "Three messages",
          }),
        },
      ]),
    })
    await withAccount(
      store.db,
      accountId,
      async (scope) => {
        expect((await getRun(scope, run!.id))?.status).toBe(
          "completed"
        )
        expect(
          (await listRunEvents(scope, run!.id)).map(
            (e) => `${e.step}:${e.outcome}`
          )
        ).toEqual([
          "mail.read_mail:started",
          "mail.read_mail:succeeded",
        ])
        expect(
          (await getResult(scope, run!.id))?.sections
        ).toEqual([
          {
            name: "Summary",
            type: "text",
            value: "Three messages",
          },
        ])
      }
    )
  })

  it("with no reasoning service, every sample agent of a demo account runs on the script and completes", async () => {
    const { accountId } = await startDemoSession()
    const { rows } = await store.pool.query<{ id: string }>(
      "select id from agents where account_id = $1",
      [accountId]
    )
    for (const agent of rows) {
      const queued = await requestRun(
        store.db,
        accountId,
        agent.id
      )
      expect(queued).toMatchObject({ ok: true })
      const run = await claimNext(store.db)
      const finished = await executeClaimedRun(
        store.db,
        run!,
        {
          workerId: "w1",
          gateway: client,
          log,
          demoModel: demoModel(),
        }
      )
      expect(finished?.status).toBe("completed")
      await withAccount(
        store.db,
        accountId,
        async (scope) => {
          const result = await getResult(scope, run!.id)
          expect(
            JSON.stringify(result?.sections)
          ).toContain(demoNote)
        }
      )
    }
  })

  it("an address past its demo sign-ins an hour is refused plainly, others are not, and only a hash of the address is kept", async () => {
    for (let i = 0; i < 5; i++) {
      await startDemoSession("203.0.113.7")
    }
    const refused = await demo(
      new Request("http://localhost/api/v1/auth/demo", {
        method: "POST",
        headers: {
          "x-forwarded-for": "10.9.9.9, 203.0.113.7",
        },
      })
    )
    expect(refused.headers.get("location")).toContain(
      "reason=rate_limited"
    )
    expect(refused.headers.getSetCookie()).toEqual([])
    const other = await startDemoSession("203.0.113.8")
    expect(other.accountId).toBeTruthy()
    const { rows } = await store.pool.query(
      "select count(*)::int as n, bool_or(demo_origin like '%203.0.113%') as raw from accounts where demo"
    )
    expect(rows[0]).toEqual({ n: 6, raw: false })
  })

  it("a client-supplied leading entry of x-forwarded-for does not change the address the limit counts", async () => {
    for (let i = 0; i < 5; i++) {
      await startDemoSession(`198.51.100.${i}, 192.0.2.5`)
    }
    const refused = await demo(
      new Request("http://localhost/api/v1/auth/demo", {
        method: "POST",
        headers: {
          "x-forwarded-for": "6.6.6.6, 192.0.2.5",
        },
      })
    )
    expect(refused.headers.get("location")).toContain(
      "reason=rate_limited"
    )
  })

  it("demo sign-ins without a readable client address are not counted against a shared bucket", async () => {
    for (let i = 0; i < 6; i++) {
      expect(
        (await startDemoSession()).accountId
      ).toBeTruthy()
    }
    const { rows } = await store.pool.query(
      "select count(*)::int as n from accounts where demo and demo_origin is null"
    )
    expect(rows[0].n).toBe(6)
  })

  it("sign-ins older than an hour no longer count", async () => {
    for (let i = 0; i < 5; i++) {
      await startDemoSession("203.0.113.9")
    }
    await store.pool.query(
      "update accounts set created_at = now() - interval '2 hours' where demo"
    )
    expect(
      (await startDemoSession("203.0.113.9")).accountId
    ).toBeTruthy()
  })

  it("with the live demo accounts at the cap the demo is full, and expired ones do not count", async () => {
    await store.pool.query(
      "insert into accounts (demo, demo_origin, created_at) select true, 'x' || g, now() - interval '2 days' from generate_series(1, 200) g"
    )
    expect(
      (await startDemoSession("198.51.100.1")).accountId
    ).toBeTruthy()
    await store.pool.query(
      "insert into accounts (demo, demo_origin) select true, 'y' || g from generate_series(1, 199) g"
    )
    const full = await demo(
      new Request("http://localhost/api/v1/auth/demo", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.2" },
      })
    )
    expect(full.headers.get("location")).toContain(
      "reason=demo_full"
    )
  })

  it("a demo account's run counts against the daily run cap", async () => {
    const first = await startDemoSession("198.51.100.3")
    const second = await startDemoSession("198.51.100.4")
    const agentFor = async (accountId: string) => {
      const saved = await saveAgent(store.db, accountId, {
        name: "a",
        objective: "o",
        instructions: "i",
        outputFormat: "f",
        skills: [{ app: "mail", actions: ["read_mail"] }],
      })
      if (!saved.ok) throw new Error(saved.reason)
      return saved.id
    }
    expect(
      await requestRun(
        store.db,
        first.accountId,
        await agentFor(first.accountId),
        { dailyRunCap: 1 }
      )
    ).toMatchObject({ ok: true })
    expect(
      await requestRun(
        store.db,
        second.accountId,
        await agentFor(second.accountId),
        { dailyRunCap: 1 }
      )
    ).toMatchObject({ ok: false, condition: "run_cap" })
  })
})
