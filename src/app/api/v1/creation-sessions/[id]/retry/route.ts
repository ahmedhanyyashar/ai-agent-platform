import { z } from "zod"

import { retry } from "@/modules/creation"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  noModelService,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { creationDeps } from "@/server/model"

export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/creation-sessions/[id]/retry">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const deps = await creationDeps(context.accountId)
    if (!deps) return noModelService()
    const session = z.uuid().safeParse(id).success
      ? await retry(deps, context.accountId, id)
      : null
    return session
      ? Response.json(session)
      : errorResponse(404, "not_found", "Nothing to retry.")
  }
)
