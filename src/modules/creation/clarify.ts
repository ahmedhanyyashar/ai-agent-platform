import { z } from "zod"

// The model either asks one question with selectable answers or says the
// prompt is clear enough (FR-10).
export const clarifyReply = z.union([
  z.object({ ready: z.literal(true) }),
  z.object({
    question: z.string().trim().min(1),
    options: z.array(z.string().trim().min(1)).max(6),
  }),
])

export const clarifyPrompt =
  'Decide whether the prompt is ambiguous. Reply with JSON: {"ready":true} when it is clear, otherwise {"question":"...","options":["...","..."]} asking exactly one question. Do not repeat answered questions.'
