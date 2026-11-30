import { z } from "zod"

import { loadConfig, parameters } from "@/lib/config"
import { completeSignIn } from "@/modules/account"
import { completeOperatorSignIn } from "@/modules/operations"
import { getDatabase } from "@/server/context"
import { withRequestContext } from "@/server/middleware"
import { withSignInLimit } from "@/server/rate-limit"
import {
  flowCookie,
  identityProviders,
  operatorCookie,
  readCookie,
  redirect,
  sessionCookie,
  sessionMaxAgeSeconds,
  setCookie,
} from "@/server/session"

const flowSchema = z.object({
  provider: z.string(),
  scope: z.enum(["user", "operator"]).default("user"),
  timezone: z.string(),
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
})

export const GET = withRequestContext(
  withSignInLimit(async (request) => {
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
    if (flow.data.scope === "operator") {
      const operator = await completeOperatorSignIn({
        db: getDatabase(),
        provider,
        callbackUrl,
        checks: flow.data,
        operators: env.OPERATOR_IDENTITIES,
      })
      const response = redirect(
        new URL(
          operator.ok
            ? "/operator"
            : `/operator/sign-in?reason=${operator.reason}`,
          env.NEXT_PUBLIC_APP_URL
        )
      )
      response.headers.append(
        "set-cookie",
        setCookie(flowCookie, "", {
          path: "/api/v1/auth",
          maxAgeSeconds: 0,
        })
      )
      if (operator.ok) {
        response.headers.append(
          "set-cookie",
          setCookie(operatorCookie, operator.token, {
            path: "/",
            maxAgeSeconds:
              parameters.operatorSessionHours * 3600,
          })
        )
      }
      return response
    }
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
)
