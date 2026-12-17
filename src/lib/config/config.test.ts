import { describe, expect, it, vi } from "vitest"

import { loadConfig } from "./index"

const valid = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  DATABASE_URL:
    "postgres://root:password@localhost:5432/db",
}

const worker = {
  DATABASE_URL: valid.DATABASE_URL,
  GATEWAY_URL: "http://localhost:4002",
}

describe("loadConfig", () => {
  it("returns the validated environment with defaults", () => {
    const { env, parameters } = loadConfig("web", valid)

    expect(env.NEXT_PUBLIC_APP_URL).toBe(
      valid.NEXT_PUBLIC_APP_URL
    )
    expect(env.LOG_LEVEL).toBe("info")
    expect(parameters.runTimeLimitMinutes).toBe(15)
  })

  it("refuses a missing value", () => {
    expect(() => loadConfig("web", {})).toThrow()
    expect(() =>
      loadConfig("web", {
        NEXT_PUBLIC_APP_URL: valid.NEXT_PUBLIC_APP_URL,
      })
    ).toThrow()
    expect(() =>
      loadConfig("worker", {
        DATABASE_URL: valid.DATABASE_URL,
      })
    ).toThrow()
  })

  it("production names the trusted proxy hops", () => {
    const production = { ...valid, NODE_ENV: "production" }
    // the boot fails and logs which variable is missing and why
    const logged = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})
    expect(() => loadConfig("web", production)).toThrow()
    expect(JSON.stringify(logged.mock.calls)).toContain(
      "TRUSTED_PROXY_HOPS must be set in production"
    )
    logged.mockRestore()
    expect(
      loadConfig("web", {
        ...production,
        TRUSTED_PROXY_HOPS: "0",
      }).env.TRUSTED_PROXY_HOPS
    ).toBe(0)
  })

  it("refuses a malformed value", () => {
    expect(() =>
      loadConfig("web", { ...valid, LOG_LEVEL: "loud" })
    ).toThrow()
    expect(() =>
      loadConfig("web", {
        ...valid,
        NEXT_PUBLIC_APP_URL: "no",
      })
    ).toThrow()
    expect(() =>
      loadConfig("gateway", { PORT: "http" })
    ).toThrow()
  })

  it("gives each application only its own variables", () => {
    const { env } = loadConfig("worker", worker)
    expect(env.PORT).toBe(4001)
    expect(env.WORKER_ID).toMatch(/^worker-/)
    expect(
      loadConfig("gateway", {
        DATABASE_URL: worker.DATABASE_URL,
      }).env.PORT
    ).toBe(4002)
  })

  it("sizes the connection pools by configuration with defaults that fit db-f1-micro", () => {
    expect(
      loadConfig("web", valid).env.DATABASE_POOL_MAX
    ).toBe(3)
    expect(
      loadConfig("migrate", valid).env.JOB_QUEUE_POOL_MAX
    ).toBe(2)
    expect(
      loadConfig("worker", {
        ...worker,
        DATABASE_POOL_MAX: "5",
      }).env.DATABASE_POOL_MAX
    ).toBe(5)
  })
})
