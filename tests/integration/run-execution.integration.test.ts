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
import type { PerformActionResponse } from "@/lib/contracts"
import {
  createAccountWithIdentity,
  getRun,
  listRunEvents,
  recordConnection,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { deleteAgent, saveAgent } from "@/modules/agents"
import {
  fakeProvider,
  type FakeStep,
} from "@/modules/model-gateway"
import {
  claimRun,
  executeClaimedRun,
  reapStuckRuns,
  requestRun,
} from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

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
  gateway.close()
  await store.close()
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
  await withAccount(store.db, accountId, (scope) =>
    recordConnection(scope, {
      app: "fake",
      permissions: [],
    })
  )
  const saved = await saveAgent(store.db, accountId, {
    name: "Agent",
    objective: "o",
    instructions: "i",
    outputFormat: "f",
    skills: [{ app: "fake", actions: ["noop", "mutate"] }],
  })
  if (!saved.ok) throw new Error(saved.reason)
  agentId = saved.id
})

async function execute(
  steps: FakeStep[] | null,
  timeLimitMs?: number
) {
  const queued = await requestRun(
    store.db,
    accountId,
    agentId
  )
  if (!queued?.ok) throw new Error("not queued")
  const run = await claimRun(store.db, "w1")
  if (!run) throw new Error("not claimed")
  await executeClaimedRun(store.db, run, {
    workerId: "w1",
    gateway: client,
    log,
    provider: steps ? fakeProvider(steps) : undefined,
    timeLimitMs,
  })
  return withAccount(
    store.db,
    accountId,
    async (scope) => ({
      run: await getRun(scope, run.id),
      events: (await listRunEvents(scope, run.id)).map(
        (e) => `${e.step}:${e.outcome}`
      ),
    })
  )
}

// the gateway's answers for the first actions, then the real gateway
function flaky(
  first: PerformActionResponse[]
): typeof client {
  const queue = [...first]
  return {
    issueToken: (id) => client.issueToken(id),
    perform: async (request) =>
      queue.shift() ?? client.perform(request),
  }
}

describe("retries", () => {
  const transient = {
    status: "failed",
    reason: "service_error",
    message: "down",
    retryable: true,
  } as const
  const run = async (answers: PerformActionResponse[]) => {
    await requestRun(store.db, accountId, agentId)
    const claimed = (await claimRun(store.db, "w1"))!
    await executeClaimedRun(store.db, claimed, {
      workerId: "w1",
      gateway: flaky(answers),
      log,
      provider: fakeProvider([
        { text: "", actions: [{ name: "fake.noop" }] },
        { text: "done" },
      ]),
    })
    return withAccount(
      store.db,
      accountId,
      async (scope) => ({
        run: await getRun(scope, claimed.id),
        events: (
          await listRunEvents(scope, claimed.id)
        ).map((e) => `${e.step}:${e.outcome}`),
      })
    )
  }

  it("FR-46: a first transient failure is retried once in the same run and recorded", async () => {
    const { run: done, events } = await run([transient])
    expect(done?.status).toBe("completed")
    expect(events).toContain("retry:fake.noop:started")
    expect(
      (
        await store.pool.query(
          "select count(*)::int n from runs"
        )
      ).rows[0].n
    ).toBe(1)
  })

  it("FR-46: a second transient failure ends the run with service_error", async () => {
    const { run: done } = await run([transient, transient])
    expect(done).toMatchObject({
      status: "failed",
      failureReason: "service_error",
    })
  })
})

describe("run execution", () => {
  it("FR-24: a run whose agent is deleted while it runs ends quietly", async () => {
    await requestRun(store.db, accountId, agentId)
    const run = await claimRun(store.db, "w1")
    await deleteAgent(store.db, accountId, agentId)
    await expect(
      executeClaimedRun(store.db, run!, {
        workerId: "w1",
        gateway: client,
        log,
        provider: fakeProvider([
          { text: "", actions: [{ name: "fake.noop" }] },
          { text: "done" },
        ]),
      })
    ).resolves.toBeNull()
  })

  it("FR-43, FR-44: the model's actions go through the gateway, a refused one is journaled, and the run completes", async () => {
    const { run, events } = await execute([
      {
        text: "",
        actions: [
          { name: "fake.noop" },
          { name: "fake.unknown" },
        ],
      },
      { text: "done" },
    ])
    expect(run?.status).toBe("completed")
    expect(events).toEqual([
      "fake.noop:started",
      "fake.noop:succeeded",
      "fake.unknown:refused",
    ])
    const { rows } = await store.pool.query(
      "select count(*)::int as n from model_usage where run_id = $1",
      [run?.id]
    )
    expect(rows[0].n).toBe(2)
  })

  it("FR-53, BR-22: a completed run stores its result in the output format and never changes it", async () => {
    await store.pool.query(
      "update agent_versions set output_format = 'Summary: text' || chr(10) || 'Items: list'"
    )
    const output = JSON.stringify({
      Summary: "Fine",
      Items: ["a"],
    })
    const { run } = await execute([{ text: output }])
    expect(run?.status).toBe("completed")
    const { rows } = await store.pool.query(
      "select sections from results where run_id = $1",
      [run?.id]
    )
    expect(rows[0].sections).toEqual([
      { name: "Summary", type: "text", value: "Fine" },
      { name: "Items", type: "list", value: ["a"] },
    ])
    await expect(
      store.pool.query("update results set sections = '[]'")
    ).rejects.toThrow(/result cannot be changed/)
  })

  it("FR-54: a missing or mistyped section fails the run with invalid_result and stores no result", async () => {
    await store.pool.query(
      "update agent_versions set output_format = 'Summary: text' || chr(10) || 'Items: list'"
    )
    for (const output of [
      JSON.stringify({ Summary: "only" }),
      JSON.stringify({ Summary: "s", Items: "not a list" }),
      "not json",
    ]) {
      await store.pool.query("truncate runs cascade")
      const { run } = await execute([{ text: output }])
      expect(run).toMatchObject({
        status: "failed",
        failureReason: "invalid_result",
      })
      const { rows } = await store.pool.query(
        "select count(*)::int as n from results"
      )
      expect(rows[0].n).toBe(0)
    }
  })

  it("FR-86: an app action whose credential is gone fails the run with connection_invalid", async () => {
    const saved = await saveAgent(store.db, accountId, {
      name: "GitHub agent",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
      skills: [{ app: "github", actions: ["list_issues"] }],
    })
    if (!saved.ok) throw new Error("not saved")
    await withAccount(store.db, accountId, (scope) =>
      recordConnection(scope, {
        app: "github",
        permissions: [],
      })
    )
    agentId = saved.id
    const { run } = await execute([
      {
        text: "",
        actions: [
          {
            name: "github.list_issues",
            arguments: { repository: "o/r" },
          },
        ],
      },
    ])
    expect(run).toMatchObject({
      status: "failed",
      failureReason: "connection_invalid",
    })
  })

  it("FR-45, BR-8: a run past the time limit fails with timed_out", async () => {
    const { run } = await execute(
      [{ text: "late", delayMs: 1_000 }],
      100
    )
    expect(run).toMatchObject({
      status: "failed",
      failureReason: "timed_out",
      failureExplanation:
        "The run took longer than the time limit.",
    })
  })

  it("FR-47: with no reasoning service a configured agent fails with service_error and its explanation", async () => {
    const { run } = await execute(null)
    expect(run).toMatchObject({
      status: "failed",
      failureReason: "service_error",
    })
    expect(run?.failureExplanation).toBeTruthy()
  })

  it("FR-47: a model that never settles fails with invalid_result", async () => {
    const { run } = await execute([
      { text: "", actions: [{ name: "fake.noop" }] },
    ])
    expect(run?.failureReason).toBe("invalid_result")
  })

  it("FR-45: the watchdog fails a run past the limit with timed_out and one with a lapsed lease with service_error", async () => {
    const other = await saveAgent(store.db, accountId, {
      name: "Other",
      objective: "o",
      instructions: "i",
      outputFormat: "f",
    })
    if (!other.ok) throw new Error("not saved")
    const a = await requestRun(store.db, accountId, agentId)
    const b = await requestRun(
      store.db,
      accountId,
      other.id
    )
    if (!a?.ok || !b?.ok) throw new Error("not queued")
    await store.pool.query(
      "update runs set status = 'running', started_at = now() - interval '20 minutes', lease_expires_at = now() + interval '5 minutes' where id = $1",
      [a.run.id]
    )
    await store.pool.query(
      "update runs set status = 'running', started_at = now() - interval '1 minute', lease_expires_at = now() - interval '1 minute' where id = $1",
      [b.run.id]
    )
    const ended = await reapStuckRuns(store.db)
    expect(
      Object.fromEntries(
        ended.map((r) => [r.id, r.failureReason])
      )
    ).toEqual({
      [a.run.id]: "timed_out",
      [b.run.id]: "service_error",
    })
    expect(await reapStuckRuns(store.db)).toEqual([])
  })

  it("BR-9, FR-50: a finished run, its events and its result cannot be changed", async () => {
    const { run } = await execute([{ text: "done" }])
    expect(run?.status).toBe("completed")
    await expect(
      store.pool.query(
        "update runs set status = 'failed' where id = $1",
        [run?.id]
      )
    ).rejects.toThrow(/finished run cannot be changed/)
    await expect(
      store.pool.query(
        "insert into run_events (run_id, account_id, sequence, step, outcome) values ($1, $2, 99, 'late', 'started')",
        [run?.id, accountId]
      )
    ).rejects.toThrow(
      /finished run takes no further events/
    )
  })

  it("BR-9: an event of a running run cannot be edited", async () => {
    const queued = await requestRun(
      store.db,
      accountId,
      agentId
    )
    if (!queued?.ok) throw new Error("not queued")
    await store.pool.query(
      "update runs set status = 'running' where id = $1",
      [queued.run.id]
    )
    await store.pool.query(
      "insert into run_events (run_id, account_id, sequence, step, outcome) values ($1, $2, 1, 's', 'started')",
      [queued.run.id, accountId]
    )
    await expect(
      store.pool.query(
        "update run_events set outcome = 'succeeded'"
      )
    ).rejects.toThrow(/cannot be changed/)
  })
})
