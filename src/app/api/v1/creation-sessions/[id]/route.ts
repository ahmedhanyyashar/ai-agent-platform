import { z } from "zod"

import { discard, getSession } from "@/modules/creation"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

const missing = () =>
  errorResponse(
    404,
    "not_found",
    "No such creation session."
  )

export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/creation-sessions/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) return missing()
    const session = await getSession(
      context.db,
      context.accountId,
      id
    )
    return session ? Response.json(session) : missing()
  }
)

export const DELETE = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/creation-sessions/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) return missing()
    await discard(context.db, context.accountId, id)
    return new Response(null, { status: 204 })
  }
)
