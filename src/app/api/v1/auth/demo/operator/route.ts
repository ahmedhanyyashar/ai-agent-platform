import { loadConfig, parameters } from "@/lib/config"
import { createOperatorSession } from "@/modules/operations"
import { getDatabase } from "@/server/context"
import { demoOperatorEnabled } from "@/server/demo-operator"
import { withRequestContext } from "@/server/middleware"
import {
  operatorCookie,
  redirect,
  setCookie,
} from "@/server/session"

// The operator of a local demo run. Anywhere else the route does not exist.
export const POST = withRequestContext(async () => {
  if (!demoOperatorEnabled()) {
    return new Response(null, { status: 404 })
  }
  const token = await createOperatorSession(
    getDatabase(),
    "demo:operator@localhost"
  )
  const response = redirect(
    new URL(
      "/operator",
      loadConfig("web").env.NEXT_PUBLIC_APP_URL
    ),
    303
  )
  response.headers.append(
    "set-cookie",
    setCookie(operatorCookie, token, {
      path: "/",
      maxAgeSeconds: parameters.operatorSessionHours * 3600,
    })
  )
  return response
})
