import { reinstateAccount } from "@/modules/operations"
import { requestOperator } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-74: reinstates an account with a reason, audited.
export const POST = withRequestContext(
  async (
    request: Request,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const context = await requestOperator(request)
    if (!context) return unauthenticated()
    const body = (await request
      .json()
      .catch(() => null)) as {
      reason?: unknown
    } | null
    const result = await reinstateAccount(
      context.db,
      context.operator,
      (await params).id,
      typeof body?.reason === "string" ? body.reason : ""
    )
    return result.ok
      ? new Response(null, { status: 204 })
      : errorResponse(
          400,
          "invalid_request",
          result.reason === "reason_required"
            ? "A reason is required."
            : "The account is unknown or not suspended."
        )
  }
)
