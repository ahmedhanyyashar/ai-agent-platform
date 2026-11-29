import { createUIMessageStreamResponse } from "ai"
import { z } from "zod"

import { openThread, streamMessage } from "@/modules/chat"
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

// What useChat sends: the thread so far, whose last entry is the new
// message.
const body = z.object({
  messages: z
    .array(
      z.object({
        role: z.string(),
        parts: z.array(
          z.object({
            type: z.string(),
            text: z.string().optional(),
          })
        ),
      })
    )
    .min(1),
})

// FR-58 to FR-61: sends a message and streams the answer.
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
    const last = parsed.success
      ? parsed.data.messages.at(-1)
      : undefined
    const text = last?.parts
      .map((p) => (p.type === "text" ? (p.text ?? "") : ""))
      .join("")
      .trim()
    if (!last || last.role !== "user" || !text) {
      return errorResponse(
        400,
        "invalid_request",
        "Write a message to send."
      )
    }
    const result = await streamMessage(
      chatDeps(),
      context.accountId,
      id,
      text
    )
    if (result.ok) {
      return createUIMessageStreamResponse({
        stream: result.stream,
      })
    }
    return result.reason === "not_found"
      ? missing()
      : noModelService()
  }
)
