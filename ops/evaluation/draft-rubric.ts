import { agentInput } from "@/lib/contracts"
import { validateSchedule } from "@/lib/schedule"

// The structural rubric of the draft quality requirement: a draft needs no structural edit when
// its fields are complete and its skills match the apps the prompt needs.
// Wording quality is not scored here; the real-service review does that.

export type ReferencePrompt = {
  id: string
  prompt: string
  // apps in the catalog the prompt needs
  apps: string[]
  // apps the prompt needs that the catalog does not have
  unsupported: string[]
  schedule:
    "manual" | "once" | "daily" | "weekly" | "monthly"
}

export type CatalogApps = {
  app: string
  actions: string[]
}[]

export type Score = {
  accepted: boolean
  failures: string[]
}

const same = (a: string[], b: string[]) =>
  a.length === b.length &&
  [...a].sort().join("\n") === [...b].sort().join("\n")

// Scores one draft against what its prompt expects. A missing draft (the
// creation session did not reach a draft) is not accepted.
export function scoreDraft(
  draft: unknown,
  expected: ReferencePrompt,
  catalog: CatalogApps,
  timezone = "UTC"
): Score {
  if (draft === null || draft === undefined) {
    return { accepted: false, failures: ["no draft"] }
  }
  const failures: string[] = []
  const parsed = agentInput.safeParse(draft)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      failures.push(
        `incomplete field ${String(issue.path[0])}`
      )
    }
    return { accepted: false, failures }
  }
  const value = parsed.data

  const schedule = validateSchedule(
    value.schedule,
    timezone
  )
  if (!schedule.ok) failures.push("schedule is not valid")
  else if (schedule.schedule.kind !== expected.schedule) {
    failures.push(
      `schedule is ${schedule.schedule.kind}, expected ${expected.schedule}`
    )
  }

  for (const skill of value.skills) {
    const app = catalog.find((c) => c.app === skill.app)
    if (!app) {
      failures.push(
        `skill app ${skill.app} is not in the catalog`
      )
      continue
    }
    for (const action of skill.actions) {
      if (!app.actions.includes(action)) {
        failures.push(
          `skill action ${skill.app}.${action} does not exist`
        )
      }
    }
  }
  const apps = value.skills.map((s) => s.app)
  if (!same(apps, expected.apps)) {
    failures.push(
      `skills cover [${apps.join(", ")}], expected [${expected.apps.join(", ")}]`
    )
  }

  const named = (draft as { unsupportedApps?: string[] })
    .unsupportedApps
  if (!same(named ?? [], expected.unsupported)) {
    failures.push(
      `unsupported apps named [${(named ?? []).join(", ")}], expected [${expected.unsupported.join(", ")}]`
    )
  }
  return { accepted: failures.length === 0, failures }
}

// The accepted share of a set of scores, as a number between 0 and 1.
export function acceptedShare(scores: Score[]) {
  return scores.length === 0
    ? 0
    : scores.filter((s) => s.accepted).length /
        scores.length
}
