import { disableApp, enableApp } from "@/modules/operations"
import { requestOperator } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-76: disables or enables an app for every account, with a reason.
export const POST = withRequestContext(async (request) => {
  const context = await requestOperator(request)
  if (!context) return unauthenticated()
  const body = (await request.json().catch(() => null)) as {
    app?: unknown
    reason?: unknown
    enabled?: unknown
  } | null
  if (typeof body?.app !== "string" || body.app === "") {
    return errorResponse(
      400,
      "invalid_request",
      "Name the app."
    )
  }
  const change =
    body.enabled === true ? enableApp : disableApp
  const result = await change(
    context.db,
    context.operator,
    body.app,
    typeof body.reason === "string" ? body.reason : ""
  )
  return result.ok
    ? new Response(null, { status: 204 })
    : errorResponse(
        400,
        "invalid_request",
        result.reason === "reason_required"
          ? "A reason is required."
          : "The app is already in that state."
      )
})
