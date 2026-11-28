import { z } from "zod"

import { versionsOf } from "@/modules/agents"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/versions">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const versions = z.uuid().safeParse(id).success
      ? await versionsOf(context.db, context.accountId, id)
      : []
    return versions.length
      ? Response.json(versions)
      : errorResponse(404, "not_found", "No such agent.")
  }
)
