import { z } from "zod"

import { reasonCode } from "./errors"

// ENT-7 states (lifecycles: Run).
export const runStatus = z.enum([
  "queued",
  "running",
  "completed",
  "failed",
  "cancelled",
  "skipped",
])
export type RunStatus = z.infer<typeof runStatus>

export const requestRunBody = z.object({
  agentId: z.uuid(),
})
export type RequestRunBody = z.infer<typeof requestRunBody>

export const run = z.object({
  id: z.uuid(),
  agentId: z.uuid(),
  status: runStatus,
  failureReason: reasonCode.nullable(),
  failureExplanation: z.string().nullable(),
  queuedAt: z.iso.datetime(),
  startedAt: z.iso.datetime().nullable(),
  endedAt: z.iso.datetime().nullable(),
})
export type Run = z.infer<typeof run>
