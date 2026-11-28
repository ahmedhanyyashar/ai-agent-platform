import { loadConfig } from "@/lib/config"
import {
  isDemoAccount,
  withAccount,
} from "@/lib/data-access"
import { catalog } from "@/modules/adapters"
import { startAuthorization } from "@/modules/connections"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { redirect, setCookie } from "@/server/session"

export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const base = loadConfig("web").env.NEXT_PUBLIC_APP_URL
  // FR-99, BR-34: a demo account uses the sample apps only
  if (
    await withAccount(
      context.db,
      context.accountId,
      isDemoAccount
    )
  ) {
    return redirect(new URL("/apps?failed=demo", base))
  }
  const query = new URL(request.url).searchParams
  const result = startAuthorization({
    catalog: catalog(),
    app: query.get("app") ?? "",
    actions: query
      .get("actions")
      ?.split(",")
      .filter(Boolean),
    redirectUri: new URL(
      "/api/v1/connections/callback",
      base
    ).href,
  })
  if (!result.ok) {
    return redirect(
      new URL(`/apps?failed=${result.reason}`, base)
    )
  }
  const response = redirect(result.url)
  response.headers.append(
    "set-cookie",
    setCookie(
      "connection_flow",
      Buffer.from(JSON.stringify(result.flow)).toString(
        "base64url"
      ),
      { path: "/api/v1/connections", maxAgeSeconds: 600 }
    )
  )
  return response
})
