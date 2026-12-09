import { parameters } from "@/lib/config"
import {
  createAccountWithIdentity,
  recordConnection,
  usageOfRun,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { saveAgent } from "@/modules/agents"
import {
  claimRun,
  executeClaimedRun,
  requestRun,
} from "@/modules/runs"
import type { GatewayClient } from "@/modules/runtime"

import {
  averageCost,
  priceUsage,
  type RunCost,
} from "../ops/evaluation/cost"
import agents from "../ops/evaluation/cost-agents.json"
import rates from "../ops/evaluation/model-rates.json"
import {
  fakeModel,
  type FakeStep,
} from "../tests/support/model"
import { freshStack } from "./support/stack"

// Runs each fixed agent through the worker's run path (`executeClaimedRun`:
// the runtime loop, the model gateway and its metering) against a scripted
// AI SDK mock model whose token usage is fixed per step type, then reads
// the usage the product recorded for each run and prices it at the
// configured rates. The usage is scripted, so the figure checks the
// harness; it is not the NFR-16 figure. Run with `pnpm eval:cost`.
const ceiling = parameters.costCeilingPerCompletedRunUsd
const { db, pool } = await freshStack()
const log = createLogger({}, "error", () => {})
const modelRates: Record<
  string,
  {
    inputPerMillionUsd: number
    outputPerMillionUsd: number
  }
> = rates.models

type Outcome = "performed" | "refused" | "transient"
type Agent = (typeof agents.agents)[number]

// The app side of the gateway: each action answers as its scripted
// outcome says; a transient one fails once, retryably, per call key.
function scriptedGateway(agent: Agent): GatewayClient {
  const outcomes = new Map<string, Outcome>()
  for (const s of agent.script) {
    for (const a of ("actions" in s ? s.actions : []) ??
      []) {
      outcomes.set(a.name, a.outcome as Outcome)
    }
  }
  const failed = new Set<string>()
  return {
    issueToken: async () => "eval-token",
    perform: async (request) => {
      const name = `${request.app}.${request.action}`
      const outcome = outcomes.get(name)
      if (outcome === "refused") {
        return {
          status: "refused",
          reason: "not permitted",
        }
      }
      if (
        outcome === "transient" &&
        !failed.has(request.idempotencyKey)
      ) {
        failed.add(request.idempotencyKey)
        return {
          status: "failed",
          reason: "service_error",
          message: "try again",
          retryable: true,
        }
      }
      return { status: "performed", result: [] }
    },
  }
}

function modelFor(agent: Agent) {
  const steps: FakeStep[] = agent.script.map((s) => {
    const tokens =
      agents.stepUsage[s.step as "action" | "answer"]
    return s.step === "answer"
      ? {
          text: JSON.stringify({
            Summary: "ok",
            Issues: ["ok"],
            "Pull requests": ["ok"],
            Questions: ["ok"],
            Stale: ["ok"],
            Quiet: ["ok"],
          }),
          ...tokens,
        }
      : {
          text: "",
          actions: "actions" in s ? s.actions : [],
          ...tokens,
        }
  })
  return fakeModel(steps)
}

const runs: RunCost[] = []
for (const agent of agents.agents) {
  const accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "eval",
      subject: agent.id,
      email: null,
      timezone: "UTC",
    })
  )
  const saved = await saveAgent(db, accountId, {
    name: agent.name,
    objective: agent.objective,
    instructions: agent.instructions,
    outputFormat: agent.outputFormat,
    skills: agent.skills,
  })
  if (!saved.ok)
    throw new Error(`${agent.id}: ${saved.reason}`)
  for (const s of agent.skills) {
    await withAccount(db, accountId, (scope) =>
      recordConnection(scope, {
        app: s.app,
        permissions: ["read"],
      })
    )
  }
  const rate = modelRates[agent.model]
  if (!rate)
    throw new Error(
      `${agent.id}: no rate for ${agent.model}`
    )
  for (let i = 0; i < agent.runs; i++) {
    const queued = await requestRun(db, accountId, saved.id)
    if (!queued?.ok)
      throw new Error(`${agent.id}: run not queued`)
    const claimed = await claimRun(db, queued.run.id)
    if (!claimed)
      throw new Error(`${agent.id}: run not claimed`)
    const finished = await executeClaimedRun(db, claimed, {
      workerId: "eval",
      gateway: scriptedGateway(agent),
      log,
      model: modelFor(agent),
    })
    const metered = await withAccount(
      db,
      accountId,
      (scope) => usageOfRun(scope, claimed.id)
    )
    const cost = priceUsage(metered, rate)
    const completed = finished?.status === "completed"
    if (!completed) {
      console.error(
        `${agent.id}: run ${finished?.status} ${finished?.failureReason ?? ""}`
      )
    }
    runs.push({ agentId: agent.id, completed, usd: cost })
  }
}

const report = averageCost(runs)
console.log(
  `Agent set version ${agents.version}, rates version ${rates.version}`
)
console.log(
  "| Agent | Completed runs | Average per completed run (USD) |"
)
console.log(
  "| ----- | -------------- | ------------------------------- |"
)
for (const p of report.perAgent) {
  console.log(
    `| ${p.agentId} | ${p.completed} | ${p.averageUsd.toFixed(6)} |`
  )
}
console.log(
  `Average per completed run ${report.averageUsd.toFixed(6)} USD over ${report.completed} completed runs (${report.totalUsd.toFixed(6)} USD in all), ceiling ${ceiling} USD. Mock model with scripted usage: a harness check, not the NFR-16 figure.`
)
await pool.end()
process.exit(report.averageUsd <= ceiling ? 0 : 1)
