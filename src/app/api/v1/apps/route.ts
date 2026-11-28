import { catalog } from "@/modules/adapters"
import { listApps } from "@/modules/connections"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  return Response.json(
    await listApps(context.db, context.accountId, catalog())
  )
})
