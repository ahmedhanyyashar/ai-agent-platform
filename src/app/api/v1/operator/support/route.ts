import { recordSupportCount } from "@/modules/operations"
import { requestOperator } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-92: records the number of open support items.
export const POST = withRequestContext(async (request) => {
  const context = await requestOperator(request)
  if (!context) return unauthenticated()
  const body = (await request.json().catch(() => null)) as {
    openItems?: unknown
  } | null
  const result = await recordSupportCount(
    context.db,
    context.operator,
    Number(body?.openItems)
  )
  return result.ok
    ? new Response(null, { status: 204 })
    : errorResponse(
        400,
        "invalid_request",
        "Enter a whole number."
      )
})
