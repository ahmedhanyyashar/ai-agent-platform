import { requestRunBody } from "@/lib/contracts"
import { isUniqueViolation } from "@/lib/data-access"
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
  try {
    const run = await requestRun(
      db,
      accountId,
      parsed.data.agentId
    )
    if (!run) {
      return errorResponse(
        404,
        "not_found",
        "No such agent."
      )
    }
    return Response.json({ id: run.id }, { status: 201 })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    return errorResponse(
      409,
      "invalid_request",
      "This agent already has a run in progress."
    )
  }
})
