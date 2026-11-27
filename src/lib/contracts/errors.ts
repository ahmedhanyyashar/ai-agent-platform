import { z } from "zod"

// FR-47: the reasons a run fails.
export const reasonCode = z.enum([
  "timed_out",
  "invalid_result",
  "connection_invalid",
  "app_error",
  "service_error",
])
export type ReasonCode = z.infer<typeof reasonCode>

// Every interface failure carries a reason a program can read and a message
// a person can read (IF-5).
export const apiError = z.object({
  reason: z.union([
    reasonCode,
    z.enum(["invalid_request", "not_found", "internal"]),
  ]),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional(),
})
export type ApiError = z.infer<typeof apiError>
