import { z } from "zod"

import { resumeAgent } from "@/modules/agents"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/resume">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const found =
      z.uuid().safeParse(id).success &&
      (await resumeAgent(context.db, context.accountId, id))
    return found
      ? new Response(null, { status: 204 })
      : errorResponse(404, "not_found", "No such agent.")
  }
)
