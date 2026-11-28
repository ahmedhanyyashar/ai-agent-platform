import { z } from "zod"

import { saveDraft } from "@/modules/creation"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  saveFailure,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/creation-sessions/[id]/save">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) {
      return errorResponse(
        404,
        "not_found",
        "No such creation session."
      )
    }
    const result = await saveDraft(
      context.db,
      context.accountId,
      id,
      await request.json().catch(() => null)
    )
    return result.ok
      ? Response.json(
          { id: result.agentId },
          { status: 201 }
        )
      : saveFailure(result)
  }
)
