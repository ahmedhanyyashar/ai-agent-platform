import { z } from "zod"

import { markViewed } from "@/modules/dashboard"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// PAT-14: opening a notification marks it viewed.
export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/notifications/[id]/view">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) {
      return errorResponse(
        404,
        "not_found",
        "No such notification."
      )
    }
    await markViewed(context.db, context.accountId, { id })
    return new Response(null, { status: 204 })
  }
)
