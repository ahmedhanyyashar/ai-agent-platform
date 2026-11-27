import { describe, expect, it } from "vitest"

import { loadConfig } from "./index"

const valid = {
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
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
  })

  it("refuses a malformed value", () => {
    expect(() =>
      loadConfig("web", { ...valid, LOG_LEVEL: "loud" })
    ).toThrow()
    expect(() =>
      loadConfig("web", {
        NEXT_PUBLIC_APP_URL: "not a url",
      })
    ).toThrow()
  })

  it("needs nothing public for the worker and the gateway", () => {
    expect(loadConfig("worker", {}).env.LOG_LEVEL).toBe(
      "info"
    )
    expect(loadConfig("gateway", {}).env.LOG_LEVEL).toBe(
      "info"
    )
  })
})
