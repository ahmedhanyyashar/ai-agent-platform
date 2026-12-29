import { z } from "zod"

import { answer } from "@/modules/creation"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  noModelService,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { creationDeps } from "@/server/model"

const body = z.object({ answer: z.string().trim().min(1) })

export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/creation-sessions/[id]/answers">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const parsed = body.safeParse(
      await request.json().catch(() => null)
    )
    if (
      !parsed.success ||
      !z.uuid().safeParse(id).success
    ) {
      return errorResponse(
        400,
        "invalid_request",
        "An answer is needed."
      )
    }
    const deps = await creationDeps(context.accountId)
    if (!deps) return noModelService()
    const session = await answer(
      deps,
      context.accountId,
      id,
      parsed.data.answer
    )
    return session
      ? Response.json(session)
      : errorResponse(404, "not_found", "No open question.")
  }
)
