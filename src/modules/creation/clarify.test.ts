import { describe, expect, it } from "vitest"

import type { Adapter } from "@/modules/adapters/contract"
import type { CatalogEntry } from "@/modules/connections"

import { clarifyPrompt } from "./clarify"

const fakeAdapter = {
  app: "fake",
  actions: [
    { id: "noop", kind: "read" },
    { id: "mutate", kind: "write" },
  ],
}
const catalog = [
  {
    adapter: fakeAdapter as unknown as Adapter,
    available: true,
  },
] as CatalogEntry[]

describe("clarifyPrompt", () => {
  const prompt = clarifyPrompt(catalog)

  it("names each catalog app", () => {
    expect(prompt).toContain("fake:")
  })

  it("names what the platform can read and write", () => {
    expect(prompt).toContain("reads noop")
    expect(prompt).toContain("writes mutate")
    expect(prompt).toContain(
      "platform reads these apps itself"
    )
  })

  it("asks what the agent does, never how to build it", () => {
    expect(prompt).toContain("what the agent should do")
    expect(prompt).toContain(
      "Never ask how to build the automation"
    )
  })

  it("forbids asking the user to paste what the platform can read", () => {
    expect(prompt).toContain(
      "never ask the user to paste content"
    )
  })

  it("says plainly when a named service is outside the catalog", () => {
    expect(prompt).toContain("outside the catalog")
  })
})
