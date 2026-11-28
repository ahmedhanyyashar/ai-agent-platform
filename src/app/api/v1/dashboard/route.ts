import { summaryFor } from "@/modules/dashboard"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// SRF-2: the dashboard summary of the account.
export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  return Response.json(
    await summaryFor(context.db, context.accountId)
  )
})
