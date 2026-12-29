import { describe, expect, it } from "vitest"

import { excerpt } from "./excerpt"

const source = [
  "function a() {",
  "  if (x) {",
  "    go()",
  "  }",
  "}",
  "go()",
].join("\n")

describe("an excerpt", () => {
  it("runs from one anchor to the next, without the shared indent", () => {
    expect(excerpt("a.ts", source, "if (x)", "}")).toEqual({
      code: "if (x) {\n  go()\n}",
      line: 2,
    })
  })

  it("runs on until the block it stops in is closed", () => {
    expect(
      excerpt("a.ts", source, "function a", "if (x)").code
    ).toBe(source.split("\n").slice(0, 5).join("\n"))
  })

  it.each([
    ["gone", "}", "on 0 lines"],
    ["go()", "}", "on 2 lines"],
    ["function a", "gone", "does not follow"],
  ])("refuses the anchors %s and %s", (from, to, why) => {
    expect(() => excerpt("a.ts", source, from, to)).toThrow(
      why
    )
  })
})
