import { z } from "zod"

// Appended per run; the sequence number is the cursor of live
// updates.
export const runEvent = z.object({
  runId: z.uuid(),
  sequence: z.number().int().min(1),
  at: z.iso.datetime(),
  step: z.string().min(1),
  outcome: z.enum([
    "started",
    "succeeded",
    "failed",
    "refused",
  ]),
})
export type RunEvent = z.infer<typeof runEvent>
