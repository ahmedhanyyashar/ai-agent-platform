import { loadConfig } from "@/lib/config"
import { clientAddress, startDemo } from "@/modules/account"
import { getDatabase } from "@/server/context"
import { withRequestContext } from "@/server/middleware"
import { withSignInLimit } from "@/server/rate-limit"
import {
  redirect,
  sessionCookie,
  sessionMaxAgeSeconds,
  setCookie,
} from "@/server/session"

// FR-88: Try the demo, from the sign-in page. The client address is the one
// the trusted proxy appended to `x-forwarded-for`, never an entry the client
// supplied.
export const POST = withRequestContext(
  withSignInLimit(async (request) => {
    const { env } = loadConfig("web")
    const base = env.NEXT_PUBLIC_APP_URL
    const address = clientAddress(
      request.headers.get("x-forwarded-for"),
      env.TRUSTED_PROXY_HOPS
    )
    const demo = await startDemo(getDatabase(), address)
    if (!demo.ok) {
      return redirect(
        new URL(`/sign-in?reason=${demo.reason}`, base),
        303
      )
    }
    const response = redirect(new URL("/", base), 303)
    response.headers.append(
      "set-cookie",
      setCookie(sessionCookie, demo.token, {
        path: "/",
        maxAgeSeconds: sessionMaxAgeSeconds,
      })
    )
    return response
  })
)
