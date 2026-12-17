import { describe, expect, it } from "vitest"

import { appDisplayNames } from "./app-names"

const entries = [
  { adapter: { app: "github", name: "GitHub" } },
  { adapter: { app: "notion", name: "Notion" } },
]

describe("appDisplayNames", () => {
  it("returns the catalog display name", () => {
    expect(
      appDisplayNames(["github", "notion"], entries)
    ).toEqual(["GitHub", "Notion"])
  })
  it("falls back to the key for an unlisted app", () => {
    expect(appDisplayNames(["other"], entries)).toEqual([
      "other",
    ])
  })
})
