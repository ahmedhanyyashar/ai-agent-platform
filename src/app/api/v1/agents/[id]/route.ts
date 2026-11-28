import { z } from "zod"

import {
  deleteAgent,
  getAgent,
  saveAgent,
} from "@/modules/agents"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  saveFailure,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

const missing = () =>
  errorResponse(404, "not_found", "No such agent.")

export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) return missing()
    const agent = await getAgent(
      context.db,
      context.accountId,
      id
    )
    return agent ? Response.json(agent) : missing()
  }
)

// A saved change creates a new configuration version (FR-20).
export const PUT = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) return missing()
    const result = await saveAgent(
      context.db,
      context.accountId,
      await request.json().catch(() => null),
      id
    )
    return result.ok
      ? Response.json({
          id: result.id,
          version: result.version,
        })
      : saveFailure(result)
  }
)

// FR-24: removes the agent and everything of it.
export const DELETE = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const found =
      z.uuid().safeParse(id).success &&
      (await deleteAgent(context.db, context.accountId, id))
    return found
      ? new Response(null, { status: 204 })
      : missing()
  }
)
