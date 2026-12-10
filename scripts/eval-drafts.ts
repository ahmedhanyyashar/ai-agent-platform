import { loadConfig } from "@/lib/config"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { catalog } from "@/modules/adapters"
import { startSession } from "@/modules/creation"

import prompts from "../ops/evaluation/draft-prompts.json"
import {
  acceptedShare,
  scoreDraft,
  type CatalogApps,
  type ReferencePrompt,
} from "../ops/evaluation/draft-rubric"
import { fakeModel } from "../tests/support/model"
import { freshStack } from "./support/stack"

// Runs the creation path (`startSession`: clarify, then draft, then
// validation) for each reference prompt against a scripted AI SDK mock
// model, and scores each draft with the structural rubric. With the mock
// the share checks the harness; it is not the draft quality figure. Run with
// `pnpm eval:drafts`.
const target = 0.85
const { db, pool } = await freshStack()
const apps = catalog(loadConfig("web").env)
const catalogApps: CatalogApps = apps.map((e) => ({
  app: e.adapter.app,
  actions: e.adapter.actions.map((a) => a.id),
}))

const schedules = {
  manual: { kind: "manual" },
  once: { kind: "once", at: "2027-03-01T09:00" },
  daily: { kind: "daily", time: "08:00" },
  weekly: { kind: "weekly", days: [0], time: "09:00" },
  monthly: { kind: "monthly", day: 1, time: "09:00" },
}

// Faults the scripted model commits for four prompts, so the rubric has
// something to reject.
const faults: Record<string, string> = {
  p07: "drops the skills",
  p19: "omits the unsupported app",
  p33: "blank instructions",
  p41: "wrong schedule kind",
}

// The fixed draft the scripted model returns for a reference prompt.
function scripted(p: ReferencePrompt) {
  const skills = p.apps.map((app) => {
    const entry = apps.find((e) => e.adapter.app === app)!
    const read = entry.adapter.actions
      .filter((a) => a.kind === "read")
      .map((a) => a.id)
    return {
      app,
      actions: read.length
        ? read
        : [entry.adapter.actions[0].id],
    }
  })
  const draft = {
    name: `Agent ${p.id}`,
    description: p.prompt.slice(0, 60),
    objective: p.prompt,
    instructions: `Do what the objective says: ${p.prompt}`,
    outputFormat: "A short plain-text summary",
    schedule: schedules[p.schedule],
    skills,
    assumptions: [],
    unsupportedApps: p.unsupported,
  }
  switch (faults[p.id]) {
    case "drops the skills":
      return { ...draft, skills: [] }
    case "omits the unsupported app":
      // Creation validation only adds unsupported apps for skills it
      // drops; it cannot know the prompt needed one, so it cannot repair this.
      return { ...draft, unsupportedApps: [] }
    case "blank instructions":
      return { ...draft, instructions: " " }
    case "wrong schedule kind":
      return { ...draft, schedule: schedules.manual }
    default:
      return draft
  }
}

const accountId = await withSystem(db, "auth", (scope) =>
  createAccountWithIdentity(scope, {
    provider: "eval",
    subject: "drafts",
    email: null,
    timezone: "UTC",
  })
)

const rows: {
  id: string
  accepted: boolean
  why: string
}[] = []
const scores = []
for (const p of prompts.prompts as ReferencePrompt[]) {
  const model = fakeModel([
    { text: '{"ready":true}' },
    { text: JSON.stringify(scripted(p)) },
  ])
  const started = await startSession(
    { db, model, catalog: apps },
    accountId,
    p.prompt
  )
  const draft =
    started.ok && started.session.status === "draft_ready"
      ? (started.session.draft ?? null)
      : null
  const score = scoreDraft(draft, p, catalogApps)
  scores.push(score)
  rows.push({
    id: p.id,
    accepted: score.accepted,
    why: score.failures.join("; "),
  })
}

const share = acceptedShare(scores)
console.log(`Prompt set version ${prompts.version}`)
console.log("| Prompt | Accepted | Failures |")
console.log("| ------ | -------- | -------- |")
for (const r of rows) {
  console.log(
    `| ${r.id} | ${r.accepted ? "yes" : "no"} | ${r.why || "none"} |`
  )
}
console.log(
  `Accepted ${scores.filter((s) => s.accepted).length} of ${scores.length} (${(share * 100).toFixed(0)}%), target ${target * 100}%. Mock model: a harness check, not the draft quality figure.`
)
await pool.end()
process.exit(share >= target ? 0 : 1)
