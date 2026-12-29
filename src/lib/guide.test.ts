// @vitest-environment node
import {
  existsSync,
  readdirSync,
  readFileSync,
} from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vitest"

const dir = "content/guide"
const pages = readdirSync(dir).filter((f) =>
  f.endsWith(".mdx")
)
const read = (file: string) =>
  readFileSync(path.join(dir, file), "utf8")

const source = readdirSync("src", {
  recursive: true,
  encoding: "utf8",
})
  .filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."))
  .map((f) => readFileSync(path.join("src", f), "utf8"))
  .join("\n")

describe("the user guide", () => {
  it("lists every page in its navigation", () => {
    const meta = JSON.parse(read("meta.json")) as {
      pages: string[]
    }
    expect(
      meta.pages
        .filter((p) => !p.startsWith("---"))
        .map((p) => `${p}.mdx`)
        .sort()
    ).toEqual([...pages].sort())
  })

  it.each(pages)(
    "%s links only to pages that exist",
    (page) => {
      for (const [, target] of read(page).matchAll(
        /\]\(([^)]+)\)/g
      )) {
        expect(
          existsSync(path.join(dir, target!)),
          target
        ).toBe(true)
      }
    }
  )

  // a renamed button or screen fails here, not in front of a reader
  it.each(pages)(
    "%s names only labels the app has",
    (page) => {
      for (const [, label] of read(page).matchAll(
        /\*\*([^*]+)\*\*/g
      )) {
        expect(source.includes(label!), label).toBe(true)
      }
    }
  )
})
