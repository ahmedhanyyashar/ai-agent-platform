// @vitest-environment node
import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import { excerpt } from "@/lib/code-tour/excerpt"

import { runSteps } from "./steps"

// a renamed file or line fails here, not in front of a reader
describe("the code tour", () => {
  it.each(runSteps)("$title finds its source", (step) => {
    const source = readFileSync(step.file, "utf8")
    expect(
      excerpt(step.file, source, step.from, step.to).code
    ).toContain(step.from.trim())
  })
})
