import {
  randomNonce,
  randomPKCECodeVerifier,
  randomState,
} from "openid-client"

import { loadConfig } from "@/lib/config"
import { validTimezone } from "@/modules/account"
import { errorResponse } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { withSignInLimit } from "@/server/rate-limit"
import {
  flowCookie,
  identityProviders,
  redirect,
  setCookie,
} from "@/server/session"

export const GET = withRequestContext(
  withSignInLimit(async (request) => {
    const query = new URL(request.url).searchParams
    const provider = identityProviders().find(
      (p) => p.id === query.get("provider")
    )
    if (!provider) {
      return errorResponse(
        404,
        "not_found",
        "No such sign-in provider."
      )
    }
    const base = loadConfig("web").env.NEXT_PUBLIC_APP_URL
    const checks = {
      state: randomState(),
      nonce: randomNonce(),
      verifier: randomPKCECodeVerifier(),
    }
    let target: URL
    try {
      target = await provider.authorizationUrl(
        new URL("/api/v1/auth/callback", base).href,
        checks
      )
    } catch {
      return redirect(
        new URL(
          "/sign-in?reason=provider_unavailable",
          base
        )
      )
    }
    const flow = Buffer.from(
      JSON.stringify({
        provider: provider.id,
        timezone: validTimezone(query.get("tz")),
        scope:
          query.get("scope") === "operator"
            ? "operator"
            : "user",
        ...checks,
      })
    ).toString("base64url")
    const response = redirect(target)
    response.headers.append(
      "set-cookie",
      setCookie(flowCookie, flow, {
        path: "/api/v1/auth",
        maxAgeSeconds: 600,
      })
    )
    return response
  })
)
