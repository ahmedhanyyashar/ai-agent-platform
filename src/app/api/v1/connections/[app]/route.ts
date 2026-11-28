import { disconnectApp } from "@/modules/connections"
import { requestContext } from "@/server/context"
import {
  errorResponse,
  unauthenticated,
} from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { connectionVault } from "@/server/session"

// FR-29: disconnects the app and destroys its credential.
export const DELETE = withRequestContext(
  async (
    request: Request,
    ctx: RouteContext<"/api/v1/connections/[app]">
  ) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    const { app } = await ctx.params
    const done = await disconnectApp(
      context.db,
      connectionVault(),
      context.accountId,
      app
    )
    return done
      ? new Response(null, { status: 204 })
      : errorResponse(
          404,
          "not_found",
          "That app is not connected."
        )
  }
)
