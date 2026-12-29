import { afterEach, expect, test, vi } from "vitest"

import { demoOperatorEnabled } from "./demo-operator"

afterEach(() => {
  vi.unstubAllEnvs()
})

function set(flag: string, url: string) {
  vi.stubEnv("DATABASE_URL", "postgres://u:p@localhost/db")
  vi.stubEnv("NEXT_PUBLIC_APP_URL", url)
  vi.stubEnv("DEMO_OPERATOR", flag)
}

test("is off unless switched on", () => {
  set("", "http://localhost:3000")
  expect(demoOperatorEnabled(false)).toBe(false)
})

test("is on for a local demo run only", () => {
  set("1", "http://localhost:3000")
  expect(demoOperatorEnabled(false)).toBe(true)
  expect(demoOperatorEnabled(true)).toBe(false)
  set("1", "https://app.example.com")
  expect(demoOperatorEnabled(false)).toBe(false)
})
