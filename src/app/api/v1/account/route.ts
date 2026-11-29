import { requestDeletion } from "@/modules/account"
import { requestContext } from "@/server/context"
import { unauthenticated } from "@/server/errors"
import { withRequestContext } from "@/server/middleware"
import { sessionCookie, setCookie } from "@/server/session"

// FR-7, FR-87: the user's confirmed deletion of the account. The sessions
// end, so the browser's cookie is cleared too.
export const DELETE = withRequestContext(
  async (request) => {
    const context = await requestContext(request)
    if (!context) return unauthenticated()
    await requestDeletion(context.db, context.accountId)
    const response = new Response(null, { status: 204 })
    response.headers.append(
      "set-cookie",
      setCookie(sessionCookie, "", {
        path: "/",
        maxAgeSeconds: 0,
      })
    )
    return response
  }
)
