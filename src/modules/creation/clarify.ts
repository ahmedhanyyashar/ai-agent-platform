import { z } from "zod"

import type { CatalogEntry } from "@/modules/connections"

// The model either asks one question with selectable answers or says the
// prompt is clear enough.
export const clarifyReply = z.union([
  z.object({ ready: z.literal(true) }),
  z.object({
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).max(6),
  }),
])

// Names the apps the agent can use and what it can read from them, so
// the model asks what the agent should do with them and never how to
// build the automation.
export function clarifyPrompt(catalog: CatalogEntry[]) {
  const apps = catalog
    .map(({ adapter }) => {
      const reads = adapter.actions
        .filter((a) => a.kind === "read")
        .map((a) => a.id)
      const writes = adapter.actions
        .filter((a) => a.kind === "write")
        .map((a) => a.id)
      return `${adapter.app}: reads ${reads.join(", ") || "nothing"}; writes ${writes.join(", ") || "nothing"}`
    })
    .join("\n")
  return `Decide whether the prompt is ambiguous. Reply with JSON: {"ready":true} when it is clear, otherwise {"question":"...","options":["...","..."]} asking exactly one question. Do not repeat answered questions.

The agent runs on this platform and can use only these apps:
${apps}
The platform reads these apps itself when the agent runs. Ask what the agent should do with them (which channel, repository, page, what to look for, what to produce). Never ask how to build the automation (script, Zapier, GitHub Actions, code). Never say you have no access and never ask the user to paste content the platform can read. When the prompt names a service that is not in this list, say plainly in the question that it is outside the catalog and cannot be used.`
}
