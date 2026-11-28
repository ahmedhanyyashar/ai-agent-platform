import { notificationsFor } from "@/modules/dashboard"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-28, FR-66: the notifications of the account.
export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  return Response.json(
    await notificationsFor(context.db, context.accountId)
  )
})
