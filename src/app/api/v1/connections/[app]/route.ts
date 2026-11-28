import { loadConfig } from "@/lib/config"
import { revokeConnectionResponse } from "@/lib/contracts"
import { catalog } from "@/modules/adapters"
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
    const gatewayUrl = loadConfig("web").env.GATEWAY_URL
    const supported = catalog().find(
      (e) => e.adapter.app === app
    )?.adapter.revoke
    const done = await disconnectApp(
      context.db,
      connectionVault(),
      context.accountId,
      app,
      supported && gatewayUrl
        ? async () =>
            revokeConnectionResponse.parse(
              await (
                await fetch(
                  new URL(
                    "/connections/revoke",
                    gatewayUrl
                  ),
                  {
                    method: "POST",
                    body: JSON.stringify({
                      accountId: context.accountId,
                      app,
                    }),
                  }
                )
              ).json()
            ).revoked
        : undefined
    )
    return done
      ? Response.json(done)
      : errorResponse(
          404,
          "not_found",
          "That app is not connected."
        )
  }
)
