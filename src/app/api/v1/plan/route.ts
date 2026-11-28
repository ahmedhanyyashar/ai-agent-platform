import { withAccount } from "@/lib/data-access"
import { planFor } from "@/modules/account"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// SRF-11, FR-68: the plan and the usage against each quota.
export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  return Response.json(
    await withAccount(
      context.db,
      context.accountId,
      (scope) => planFor(scope)
    )
  )
})
