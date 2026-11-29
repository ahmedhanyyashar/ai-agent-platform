import { endOperatorSession } from "@/modules/operations"
import { getDatabase } from "@/server/context"
import { withRequestContext } from "@/server/middleware"
import {
  operatorCookie,
  readCookie,
  setCookie,
} from "@/server/session"

// Ends the operator session of this browser.
export const POST = withRequestContext(async (request) => {
  const token = readCookie(request, operatorCookie)
  if (token) await endOperatorSession(getDatabase(), token)
  const response = new Response(null, { status: 204 })
  response.headers.append(
    "set-cookie",
    setCookie(operatorCookie, "", {
      path: "/",
      maxAgeSeconds: 0,
    })
  )
  return response
})
