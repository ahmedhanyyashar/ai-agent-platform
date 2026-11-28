import { endSession } from "@/modules/account"
import { getDatabase } from "@/server/context"
import { withRequestContext } from "@/server/middleware"
import {
  readCookie,
  sessionCookie,
  setCookie,
} from "@/server/session"

// FR-4: ends the session of this browser.
export const POST = withRequestContext(async (request) => {
  const token = readCookie(request, sessionCookie)
  if (token) await endSession(getDatabase(), token)
  const response = new Response(null, { status: 204 })
  response.headers.append(
    "set-cookie",
    setCookie(sessionCookie, "", {
      path: "/",
      maxAgeSeconds: 0,
    })
  )
  return response
})
