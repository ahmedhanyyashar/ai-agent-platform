import { z } from "zod"

import { loadConfig } from "@/lib/config"
import { catalog } from "@/modules/adapters"
import { completeAuthorization } from "@/modules/connections"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import {
  connectionVault,
  readCookie,
  redirect,
  setCookie,
} from "@/server/session"

const flowSchema = z.object({
  app: z.string(),
  actions: z.array(z.string()),
  state: z.string(),
})

export const GET = withRequestContext(async (request) => {
  const context = await requestContext(request)
  if (!context) return unauthenticated()
  const base = loadConfig("web").env.NEXT_PUBLIC_APP_URL
  const to = (query: string) =>
    redirect(new URL(`/apps?${query}`, base))
  let flow: z.infer<typeof flowSchema>
  try {
    flow = flowSchema.parse(
      JSON.parse(
        Buffer.from(
          readCookie(request, "connection_flow") ?? "",
          "base64url"
        ).toString()
      )
    )
  } catch {
    return to("failed=failed")
  }
  const called = new URL(request.url)
  const result = await completeAuthorization({
    db: context.db,
    vault: connectionVault(),
    catalog: catalog(),
    accountId: context.accountId,
    flow,
    callbackUrl: new URL(
      called.pathname + called.search,
      base
    ),
    redirectUri: new URL(
      "/api/v1/connections/callback",
      base
    ).href,
  })
  const response = result.ok
    ? to(`connected=${flow.app}`)
    : to(`failed=${result.reason}`)
  response.headers.append(
    "set-cookie",
    setCookie("connection_flow", "", {
      path: "/api/v1/connections",
      maxAgeSeconds: 0,
    })
  )
  return response
})
