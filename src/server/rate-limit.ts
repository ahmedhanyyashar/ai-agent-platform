import { loadConfig } from "@/lib/config"
import type { ApiError } from "@/lib/contracts"
import {
  clientAddress,
  limitSignIn,
} from "@/modules/account"

import { getDatabase } from "./context"

// NFR-4: a sign-in or demo endpoint answers 429 with Retry-After once the
// client address has used up its requests for the window (P-26, P-27). The
// address is the one the trusted proxy appended to `x-forwarded-for`.
export function withSignInLimit<A extends unknown[]>(
  handler: (
    request: Request,
    ...rest: A
  ) => Promise<Response>
) {
  return async (request: Request, ...rest: A) => {
    const retryAfter = await limitSignIn(
      getDatabase(),
      clientAddress(
        request.headers.get("x-forwarded-for"),
        loadConfig("web").env.TRUSTED_PROXY_HOPS
      )
    )
    if (retryAfter === null)
      return handler(request, ...rest)
    return Response.json(
      {
        reason: "rate_limited",
        message:
          "Too many sign-in attempts. Try again in a few minutes.",
      } satisfies ApiError,
      {
        status: 429,
        headers: { "retry-after": String(retryAfter) },
      }
    )
  }
}
