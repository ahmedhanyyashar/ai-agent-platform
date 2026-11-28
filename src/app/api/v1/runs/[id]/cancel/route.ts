import { z } from "zod"

import { cancelRun } from "@/modules/runs"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-48: stops a queued or running run; its events stay.
export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/runs/[id]/cancel">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const done =
      z.uuid().safeParse(id).success &&
      (await cancelRun(context.db, context.accountId, id))
    return done
      ? new Response(null, { status: 204 })
      : errorResponse(
          404,
          "not_found",
          "No queued or running run with that id."
        )
  }
)
