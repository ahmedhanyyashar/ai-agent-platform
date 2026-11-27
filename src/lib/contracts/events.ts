import { z } from "zod"

// ENT-8: appended per run; the sequence number is the cursor of live
// updates (AD-9).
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
