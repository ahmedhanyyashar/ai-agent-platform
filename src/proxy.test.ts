import { NextRequest } from "next/server"
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { proxy } from "./proxy"

const app = "https://app.example.com"

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", app)
  vi.stubEnv(
    "DATABASE_URL",
    "postgres://root:password@localhost:5432/db"
  )
})

const call = (
  method: string,
  path: string,
  headers: Record<string, string>
) =>
  proxy(
    new NextRequest(`${app}${path}`, { method, headers })
  )

// NextResponse.next() lets the request through to its route
const passed = (response: Response) =>
  response.headers.get("x-middleware-next") === "1"

describe("proxy", () => {
  it("TH-27: refuses a cross-site state-changing request with 403 and the error shape", async () => {
    for (const headers of <Record<string, string>[]>[
      { origin: "https://evil.example" },
      { "sec-fetch-site": "cross-site" },
      { "sec-fetch-site": "same-site" },
      {},
    ]) {
      const response = call("POST", "/api/v1/runs", headers)
      expect(response.status).toBe(403)
      expect(passed(response)).toBe(false)
      expect(await response.json()).toMatchObject({
        reason: "forbidden",
      })
    }
    expect(
      call("DELETE", "/api/v1/operator/apps/x", {
        origin: "https://evil.example",
      }).status
    ).toBe(403)
  })

  it("TH-27: passes a same-site state-changing request", () => {
    expect(
      passed(call("POST", "/api/v1/runs", { origin: app }))
    ).toBe(true)
    expect(
      passed(
        call("PUT", "/api/v1/agents/a/schedule", {
          "sec-fetch-site": "same-origin",
        })
      )
    ).toBe(true)
  })

  it("TH-1: the identity provider's sign-in callback still passes", () => {
    expect(
      passed(
        call(
          "GET",
          "/api/v1/auth/callback?code=c&state=s",
          {
            "sec-fetch-site": "cross-site",
          }
        )
      )
    ).toBe(true)
  })
})
