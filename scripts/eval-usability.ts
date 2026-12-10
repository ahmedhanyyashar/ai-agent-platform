import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"

import { loadConfig } from "@/lib/config"
import {
  createAccountWithIdentity,
  withSystem,
} from "@/lib/data-access"
import { catalog } from "@/modules/adapters"
import { startSession } from "@/modules/creation"
import { modelFromConfig } from "@/modules/model-gateway"

import prompts from "../ops/evaluation/draft-prompts.json"
import {
  scoreDraft,
  type CatalogApps,
  type ReferencePrompt,
} from "../ops/evaluation/draft-rubric"
import { freshStack } from "./support/stack"

// Runs the creation path (`startSession`) once for each fixed reference
// prompt against the configured real model (MODEL_PROVIDER, MODEL_NAME,
// MODEL_API_KEY) and saves each output with its wait time under
// docs/evidence/usability-pass/. The key is never printed or written.
// Run with `pnpm eval:usability`.
const outDir = "docs/evidence/usability-pass"
const paceMs = Number(
  process.env.USABILITY_PACE_MS ?? 26_000
)
const { env } = loadConfig("web")
const model = modelFromConfig({
  provider: env.MODEL_PROVIDER,
  name: env.MODEL_NAME,
  apiKey: env.MODEL_API_KEY,
})
if (!model) {
  console.error("No model is configured; nothing to run.")
  process.exit(2)
}
const { db, pool } = await freshStack()
const apps = catalog(env)
const catalogApps: CatalogApps = apps.map((e) => ({
  app: e.adapter.app,
  actions: e.adapter.actions.map((a) => a.id),
}))
mkdirSync(outDir, { recursive: true })

// The free tier allows 20 requests a day per model and project, and one
// scenario makes up to 2, so a run stops after this many scenarios.
const maxScenarios = Number(process.env.USABILITY_MAX ?? 10)
let ran = 0
const rows: string[] = []
for (const p of prompts.prompts as ReferencePrompt[]) {
  if (ran >= maxScenarios) break
  // A scenario with a saved output from a real answer is not run again, so
  // a stopped run continues where it ended.
  const saved = `${outDir}/${p.id}.json`
  if (existsSync(saved)) {
    const status = JSON.parse(
      readFileSync(saved, "utf8")
    ).status
    if (
      status === "clarifying" ||
      status === "draft_ready"
    ) {
      console.log(`${p.id} kept (${status})`)
      continue
    }
  }
  const accountId = await withSystem(db, "auth", (scope) =>
    createAccountWithIdentity(scope, {
      provider: "eval",
      subject: `usability-${p.id}`,
      email: null,
      timezone: "UTC",
    })
  )
  const started = Date.now()
  const result = await startSession(
    { db, model, catalog: apps },
    accountId,
    p.prompt
  )
  const seconds = (Date.now() - started) / 1000
  const session = result.ok ? result.session : null
  if (
    session?.status !== "clarifying" &&
    session?.status !== "draft_ready"
  ) {
    // A failed or refused call is a provider limit or an outage, not a
    // result: keep nothing for it and stop, so the next run continues here.
    console.log(
      `${p.id} ${session?.status ?? "refused"}: stopping, nothing saved`
    )
    break
  }
  ran += 1
  const draft = session?.draft ?? null
  const score =
    session?.status === "draft_ready"
      ? scoreDraft(draft, p, catalogApps)
      : null
  writeFileSync(
    `${outDir}/${p.id}.json`,
    JSON.stringify(
      {
        id: p.id,
        prompt: p.prompt,
        expected: {
          apps: p.apps,
          unsupported: p.unsupported,
          schedule: p.schedule,
        },
        seconds,
        status: session?.status ?? "refused",
        question: session?.question ?? null,
        draft,
        rubric: score,
      },
      null,
      2
    ) + "\n"
  )
  rows.push(
    `${p.id} ${session?.status ?? "refused"} ${seconds.toFixed(1)}s ${score ? (score.accepted ? "accepted" : score.failures.join("; ")) : "-"}`
  )
  console.log(rows[rows.length - 1])
  // the free tier of the configured service allows 5 requests a minute and
  // one scenario makes up to 2
  await new Promise((r) => setTimeout(r, paceMs))
}
await pool.end()
