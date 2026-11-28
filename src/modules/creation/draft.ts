import { z } from "zod"

import { agentInput, scheduleInput } from "@/lib/contracts"
import type { CatalogEntry } from "@/modules/connections"

const required = z.string().trim().min(1)

// What the model must return for a draft. Required fields are non-empty, so
// an invalid draft never leaves the module (FR-12).
export const modelDraft = z.object({
  name: required,
  image: z.string().trim().min(1).nullish(),
  description: z.string().trim().default(""),
  objective: required,
  instructions: required,
  outputFormat: required,
  schedule: scheduleInput,
  skills: z
    .array(
      z.object({
        app: z.string().min(1),
        actions: z.array(z.string().min(1)).min(1),
      })
    )
    .default([]),
  assumptions: z.array(z.string()).default([]),
  unsupportedApps: z.array(z.string()).default([]),
})

export type Draft = z.infer<typeof modelDraft>

// FR-13, FR-14: keeps only skills the catalog can serve; an app outside the
// catalog is named as unsupported and its skill is dropped.
export function validateDraft(
  draft: Draft,
  catalog: CatalogEntry[]
): Draft {
  const unsupported = new Set(draft.unsupportedApps)
  const skills = draft.skills.flatMap((skill) => {
    const entry = catalog.find(
      (e) => e.adapter.app === skill.app
    )
    if (!entry) {
      unsupported.add(skill.app)
      return []
    }
    const known = new Set(
      entry.adapter.actions.map((a) => a.id)
    )
    const actions = skill.actions.filter((a) =>
      known.has(a)
    )
    return actions.length
      ? [{ app: skill.app, actions }]
      : []
  })
  return {
    ...draft,
    skills,
    unsupportedApps: [...unsupported],
  }
}

export function draftPrompt(catalog: CatalogEntry[]) {
  const apps = catalog
    .map(
      ({ adapter }) =>
        `${adapter.app}: ${adapter.actions.map((a) => `${a.id} (${a.kind})`).join(", ")}`
    )
    .join("\n")
  return `Write an agent draft as JSON with the keys name, image, description, objective, instructions, outputFormat, schedule ({"kind":"manual"} unless the prompt gives timing; otherwise {"kind":"daily","time":"08:00"}, {"kind":"weekly","days":[0,2],"time":"09:00"} with Monday as 0, {"kind":"monthly","day":1,"time":"09:00"} or {"kind":"once","at":"2026-12-01T09:00"}), skills ([{app, actions}]), assumptions (strings), unsupportedApps (apps the prompt needs that are not listed). Use only these apps and actions:\n${apps}`
}

// The draft as the agent configuration it becomes when saved.
export function toConfiguration(draft: Draft) {
  return agentInput.parse({
    name: draft.name,
    image: draft.image,
    description: draft.description,
    objective: draft.objective,
    instructions: draft.instructions,
    outputFormat: draft.outputFormat,
    schedule: draft.schedule,
    skills: draft.skills,
  })
}
