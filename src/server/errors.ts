import type { ApiError } from "@/lib/contracts"

export function errorResponse(
  status: number,
  reason: ApiError["reason"],
  message: string
) {
  return Response.json(
    { reason, message } satisfies ApiError,
    {
      status,
    }
  )
}

export function unauthenticated() {
  return errorResponse(
    401,
    "unauthenticated",
    "Sign in to continue."
  )
}

// A refused save names the fields at fault.
export function saveFailure(
  result:
    | {
        reason: "invalid"
        fields: string[]
        message?: string
      }
    | { reason: "quota"; message: string }
    | { reason: "not_found" }
) {
  if (result.reason === "quota") {
    return errorResponse(
      403,
      "invalid_request",
      result.message
    )
  }
  return result.reason === "invalid"
    ? Response.json(
        {
          reason: "invalid_request",
          message:
            result.message ??
            `Required: ${result.fields.join(", ")}.`,
          details: { fields: result.fields },
        } satisfies ApiError,
        { status: 400 }
      )
    : errorResponse(404, "not_found", "No such agent.")
}

export function noModelService() {
  return errorResponse(
    503,
    "service_error",
    "The reasoning service is not available right now."
  )
}
