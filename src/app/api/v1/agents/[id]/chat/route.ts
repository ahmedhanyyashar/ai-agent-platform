import { z } from "zod"

import { openThread, sendMessage } from "@/modules/chat"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  noModelService,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { chatDeps } from "@/server/model"

const missing = () =>
  errorResponse(404, "not_found", "No such agent.")

// FR-57: the thread of the agent, created when it has none.
export const GET = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/chat">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    if (!z.uuid().safeParse(id).success) return missing()
    const thread = await openThread(
      context.db,
      context.accountId,
      id
    )
    return thread ? Response.json(thread) : missing()
  }
)

const body = z.object({ message: z.string().trim().min(1) })

// FR-58 to FR-61: sends a message and answers it.
export const POST = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/agents/[id]/chat">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { id } = await ctx.params
    const parsed = body.safeParse(
      await request.json().catch(() => null)
    )
    if (!z.uuid().safeParse(id).success) return missing()
    if (!parsed.success) {
      return errorResponse(
        400,
        "invalid_request",
        "Write a message to send."
      )
    }
    const result = await sendMessage(
      chatDeps(),
      context.accountId,
      id,
      parsed.data.message
    )
    if (result.ok)
      return Response.json({ reply: result.reply })
    if (result.reason === "pending") {
      return Response.json(
        { pending: true },
        { status: 202 }
      )
    }
    return result.reason === "not_found"
      ? missing()
      : noModelService()
  }
)
