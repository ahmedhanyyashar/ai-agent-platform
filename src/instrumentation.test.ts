import { afterEach, describe, expect, it, vi } from "vitest"

import { register } from "./instrumentation"

describe("register", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("SEC: a production start without TRUSTED_PROXY_HOPS fails at start", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_RUNTIME", "nodejs")
    vi.stubEnv("NEXT_PHASE", "")
    vi.stubEnv("TRUSTED_PROXY_HOPS", "")
    vi.stubEnv(
      "DATABASE_URL",
      "postgres://root:password@localhost:5432/db"
    )
    vi.stubEnv(
      "NEXT_PUBLIC_APP_URL",
      "http://localhost:3000"
    )
    vi.spyOn(console, "error").mockImplementation(() => {})
    const exit = vi
      .spyOn(process, "exit")
      .mockImplementation((() => undefined) as never)
    await register()
    expect(exit).toHaveBeenCalledWith(1)
  })

  it("UX: the build does not need the settings", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs")
    vi.stubEnv("NEXT_PHASE", "phase-production-build")
    vi.stubEnv("DATABASE_URL", "")
    await expect(register()).resolves.toBeUndefined()
  })
})
