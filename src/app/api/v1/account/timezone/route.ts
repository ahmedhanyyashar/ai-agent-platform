import { changeTimezone } from "@/modules/runs"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"

// FR-6: changes the timezone and recomputes the next due time of every
// schedule of the account.
export const PUT = withRequestContext(
  async (request: Request) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const body = (await request
      .json()
      .catch(() => null)) as {
      timezone?: unknown
    } | null
    const result =
      typeof body?.timezone === "string"
        ? await changeTimezone(
            context.db,
            context.accountId,
            body.timezone
          )
        : { ok: false as const }
    if (!result.ok) {
      return errorResponse(
        400,
        "invalid_request",
        "That timezone is not known."
      )
    }
    return Response.json({ nextDue: result.nextDue })
  }
)
