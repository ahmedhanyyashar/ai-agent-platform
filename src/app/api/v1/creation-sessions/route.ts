import { z } from "zod"

import { startSession } from "@/modules/creation"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  noModelService,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { creationDeps } from "@/server/model"

const body = z.object({ prompt: z.string().trim().min(1) })

export const POST = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const parsed = body.safeParse(
    await request.json().catch(() => null)
  )
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      "Describe what the agent should do."
    )
  }
  const deps = await creationDeps(context.accountId)
  if (!deps) return noModelService()
  const result = await startSession(
    deps,
    context.accountId,
    parsed.data.prompt
  )
  return result.ok
    ? Response.json(result.session, { status: 201 })
    : errorResponse(403, "invalid_request", result.message)
})
