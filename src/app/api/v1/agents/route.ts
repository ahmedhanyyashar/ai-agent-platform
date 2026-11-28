import { listAgents, saveAgent } from "@/modules/agents"
import { requestContext } from "@/server/context"
import {
  saveFailure,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  return Response.json(
    await listAgents(context.db, context.accountId)
  )
})

export const POST = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const result = await saveAgent(
    context.db,
    context.accountId,
    await request.json().catch(() => null)
  )
  return result.ok
    ? Response.json(
        { id: result.id, version: result.version },
        { status: 201 }
      )
    : saveFailure(result)
})
