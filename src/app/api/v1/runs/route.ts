import {
  requestRunBody,
  type ApiError,
} from "@/lib/contracts"
import { requestRun } from "@/modules/runs"
import { requestContext } from "@/server/context"
import { errorResponse } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const POST = withRequestContext(async (request) => {
  const parsed = requestRunBody.safeParse(
    await request.json().catch(() => undefined)
  )
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "The request needs an agentId."
    )
  }
  const context = await requestContext(request)
  if (!context) {
    return errorResponse(
      401,
      "unauthenticated",
      "Sign in to continue."
    )
  }
  const { db, accountId } = context
  const result = await requestRun(
    db,
    accountId,
    parsed.data.agentId,
    {
      idempotencyKey:
        request.headers.get("idempotency-key") ?? undefined,
    }
  )
  if (!result) {
    return errorResponse(404, "not_found", "No such agent.")
  }
  if (!result.ok) {
    return Response.json(
      {
        reason: "invalid_request",
        message: result.message,
        details: { condition: result.condition },
      } satisfies ApiError,
      { status: 409 }
    )
  }
  return Response.json(
    { id: result.run.id },
    { status: result.repeated ? 200 : 201 }
  )
})
