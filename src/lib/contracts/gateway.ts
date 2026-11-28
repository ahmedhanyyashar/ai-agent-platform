import { z } from "zod"

// IF-7: the agent runtime asks the action gateway to perform an action.
export const performActionRequest = z.object({
  runToken: z.string().min(1),
  app: z.string().min(1),
  action: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().min(1),
})
export type PerformActionRequest = z.infer<
  typeof performActionRequest
>

// A credential is never returned; a refusal names its reason.
export const performActionResponse = z.discriminatedUnion(
  "status",
  [
    z.object({
      status: z.literal("performed"),
      result: z.unknown(),
    }),
    z.object({
      status: z.literal("refused"),
      reason: z.string().min(1),
    }),
    // the action was attempted and failed; the reason decides how the run
    // ends (FR-47)
    z.object({
      status: z.literal("failed"),
      reason: z.enum([
        "connection_invalid",
        "app_error",
        "service_error",
      ]),
      message: z.string().min(1),
      // a transient failure of an action that is safe to repeat (FR-46)
      retryable: z.boolean().optional(),
    }),
  ]
)
export type PerformActionResponse = z.infer<
  typeof performActionResponse
>

// FR-83: the web application asks the gateway to withdraw the platform
// access at the app of a connection that is being disconnected.
export const revokeConnectionRequest = z.object({
  accountId: z.uuid(),
  app: z.string().min(1),
})
export const revokeConnectionResponse = z.object({
  revoked: z.boolean(),
})

// The worker asks for a run token when a run starts, so the runtime never
// holds key material (AD-21).
export const issueRunTokenRequest = z.object({
  runId: z.uuid(),
})
export const issueRunTokenResponse = z.object({
  runToken: z.string().min(1),
})
