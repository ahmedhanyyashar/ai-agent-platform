import { parameters } from "@/lib/config"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { saveAgent } from "@/modules/agents"
import { summaryFor } from "@/modules/dashboard"

import {
  traceBriefing,
  type RunRecord,
} from "../ops/evaluation/briefing-trace"
import histories from "../ops/evaluation/run-histories.json"
import { freshStack } from "./support/stack"

// Seeds each fixed run history, builds the briefing with the dashboard
// read model (`summaryFor`), and traces every statement to the run
// records. The briefing is computed from records and calls no model, so
// no mock model is involved. Run with `pnpm eval:briefing`.
const target = 1
const { db, pool } = await freshStack()
const hour = 3_600_000
const now = new Date("2026-12-01T12:00:00Z")

let traced = 0
let total = 0
const rows: string[] = []
for (const history of histories.histories) {
  const accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "eval",
      subject: history.id,
      email: null,
      timezone: "UTC",
    })
  )
  const agents = new Map<string, string>()
  const records: RunRecord[] = []
  for (const run of history.runs) {
    if (!agents.has(run.agent)) {
      const saved = await saveAgent(db, accountId, {
        name: run.agent,
        objective: "o",
        instructions: "i",
        outputFormat: "f",
      })
      if (!saved.ok) throw new Error(saved.reason)
      agents.set(run.agent, saved.id)
    }
    const at = new Date(now.getTime() - run.hoursAgo * hour)
    const { rows: made } = await pool.query<{ id: string }>(
      `insert into runs (account_id, agent_id, status, queued_at, ended_at, failure_explanation)
       values ($1, $2, $3, $4, $4, $5) returning id`,
      [
        accountId,
        agents.get(run.agent),
        run.status,
        at,
        run.explanation ?? null,
      ]
    )
    records.push({
      id: made[0].id,
      agentName: run.agent,
      status: run.status,
      explanation: run.explanation ?? null,
      inWindow:
        run.hoursAgo <= parameters.briefingWindowHours,
    })
  }
  const { briefing } = await summaryFor(db, accountId, now)
  const out = traceBriefing(
    briefing,
    records,
    parameters.briefingWindowHours
  )
  traced += out.traced
  total += out.total
  const bad = out.results
    .filter((r) => !r.traced)
    .map((r) => `${r.statement.text} (${r.problem})`)
  rows.push(
    `| ${history.id} | ${history.runs.length} | ${out.traced} of ${out.total} | ${bad.join("; ") || "none"} |`
  )
}

console.log(`History set version ${histories.version}`)
console.log("| History | Runs | Traced | Untraced |")
console.log("| ------- | ---- | ------ | -------- |")
for (const row of rows) console.log(row)
const share = total === 0 ? 0 : traced / total
console.log(
  `Traced ${traced} of ${total} statements (${(share * 100).toFixed(0)}%), target ${target * 100}%. Fixed histories on the development stack, not the real service.`
)
await pool.end()
process.exit(share >= target ? 0 : 1)
