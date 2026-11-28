import { z } from "zod"

import { setSchedule } from "@/modules/runs"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

async function apply(
  request: Request,
  ctx: RouteContext<"/api/v1/agents/[id]/schedule">,
  schedule: (body: unknown) => unknown
) {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const { id } = await ctx.params
  if (!z.uuid().safeParse(id).success) {
    return errorResponse(404, "not_found", "No such agent.")
  }
  const result = await setSchedule(
    context.db,
    context.accountId,
    id,
    schedule(await request.json().catch(() => null))
  )
  if (result.ok) {
    return Response.json({
      version: result.version,
      nextDue: result.nextDue,
    })
  }
  if (result.reason === "not_found") {
    return errorResponse(404, "not_found", "No such agent.")
  }
  return Response.json(
    {
      reason: "invalid_request",
      message: result.problems
        .map((p) => p.message)
        .join(" "),
      details: { problems: result.problems },
    },
    { status: 400 }
  )
}

// FR-33, FR-34: sets the schedule; the problem is named when it is refused.
export const PUT = withRequestContext(
  (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/schedule">
  ) =>
    apply(
      request,
      ctx,
      (body) =>
        (body as { schedule?: unknown } | null)?.schedule
    )
)

// FR-39: clearing the schedule makes the agent manual only.
export const DELETE = withRequestContext(
  (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/schedule">
  ) => apply(request, ctx, () => ({ kind: "manual" }))
)
