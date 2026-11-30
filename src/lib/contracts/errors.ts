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

// The plain-language explanation stored with each reason code.
export const reasonExplanations: Record<
  ReasonCode,
  string
> = {
  timed_out: "The run took longer than the time limit.",
  invalid_result:
    "The agent produced a result in the wrong format.",
  connection_invalid:
    "Access to an app stopped working during this run.",
  app_error: "An app refused or failed an action.",
  service_error:
    "A platform service was unavailable during this run.",
}

// Every interface failure carries a reason a program can read and a message
// a person can read (IF-5).
export const apiError = z.object({
  reason: z.union([
    reasonCode,
    z.enum([
      "invalid_request",
      "unauthenticated",
      "not_found",
      "rate_limited",
      "forbidden",
      "internal",
    ]),
  ]),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional(),
})
export type ApiError = z.infer<typeof apiError>
