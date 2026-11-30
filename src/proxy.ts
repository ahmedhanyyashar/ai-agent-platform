import { NextResponse, type NextRequest } from "next/server"

import { loadConfig } from "@/lib/config"
import type { ApiError } from "@/lib/contracts"

const changing = new Set(["POST", "PUT", "PATCH", "DELETE"])

// TH-27: a request that changes state is taken only from the platform's
// own pages. Its Origin must be the configured app origin; a browser that
// sends none must say the request is same-origin (Sec-Fetch-Site). Every
// other one is refused here, before any route runs, whatever SameSite does.
// Reads, including the identity provider's sign-in callback (checked by its
// own state, nonce and proof key), pass.
export function proxy(request: NextRequest) {
  if (!changing.has(request.method))
    return NextResponse.next()
  const app = new URL(
    loadConfig("web").env.NEXT_PUBLIC_APP_URL
  ).origin
  const origin = request.headers.get("origin")
  const same = origin
    ? origin === app
    : request.headers.get("sec-fetch-site") ===
      "same-origin"
  if (same) return NextResponse.next()
  return NextResponse.json(
    {
      reason: "forbidden",
      message:
        "This request must come from the platform's own pages.",
    } satisfies ApiError,
    { status: 403 }
  )
}

// the platform's API, the operator console's actions included
export const config = { matcher: "/api/:path*" }
