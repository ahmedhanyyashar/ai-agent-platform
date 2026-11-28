import { z } from "zod"

import { loadConfig } from "@/lib/config"
import { completeSignIn } from "@/modules/account"
import { getDatabase } from "@/server/context"
import { withRequestContext } from "@/server/middleware"
import {
  flowCookie,
  identityProviders,
  readCookie,
  redirect,
  sessionCookie,
  sessionMaxAgeSeconds,
  setCookie,
} from "@/server/session"

const flowSchema = z.object({
  provider: z.string(),
  timezone: z.string(),
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
})

export const GET = withRequestContext(async (request) => {
  const { env } = loadConfig("web")
  const back = (reason: string) =>
    redirect(
      new URL(
        `/sign-in?reason=${reason}`,
        env.NEXT_PUBLIC_APP_URL
      )
    )
  const raw = readCookie(request, flowCookie)
  const flow = flowSchema.safeParse(
    (() => {
      try {
        return JSON.parse(
          Buffer.from(raw ?? "", "base64url").toString()
        )
      } catch {
        return null
      }
    })()
  )
  const provider = flow.success
    ? identityProviders().find(
        (p) => p.id === flow.data.provider
      )
    : undefined
  if (!flow.success || !provider) return back("failed")

  // The address the provider called, on the public host.
  const called = new URL(request.url)
  const callbackUrl = new URL(
    called.pathname + called.search,
    env.NEXT_PUBLIC_APP_URL
  )
  const result = await completeSignIn({
    db: getDatabase(),
    provider,
    callbackUrl,
    checks: flow.data,
    timezone: flow.data.timezone,
    allowed: env.ALLOWED_IDENTITIES,
  })
  const response = result.ok
    ? redirect(new URL("/", env.NEXT_PUBLIC_APP_URL))
    : back(result.reason)
  response.headers.append(
    "set-cookie",
    setCookie(flowCookie, "", {
      path: "/api/v1/auth",
      maxAgeSeconds: 0,
    })
  )
  if (result.ok) {
    response.headers.append(
      "set-cookie",
      setCookie(sessionCookie, result.token, {
        path: "/",
        maxAgeSeconds: sessionMaxAgeSeconds,
      })
    )
  }
  return response
})
