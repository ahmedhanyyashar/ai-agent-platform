import { describe, expect, it } from "vitest"

import {
  parseOutputFormat,
  validateResult,
} from "./results"

const format =
  "Summary: text\nItems: list\nData: table\nSources: links"
const good = {
  Summary: "All fine",
  Items: ["a", "b"],
  Data: { columns: ["x"], rows: [["1"]] },
  Sources: [{ title: "Doc", url: "https://example.com/d" }],
}

describe("results", () => {
  it("BR-22: reads the typed sections of an output format", () => {
    expect(
      parseOutputFormat(format).sections.map((s) => s.type)
    ).toEqual(["text", "list", "table", "links"])
    expect(parseOutputFormat("A short list")).toMatchObject(
      {
        structured: false,
        sections: [{ name: "Result", type: "text" }],
      }
    )
  })

  it("FR-53, FR-55: accepts a result holding every section with its type", () => {
    const result = validateResult(
      format,
      JSON.stringify(good)
    )
    expect(result?.sections.map((s) => s.name)).toEqual([
      "Summary",
      "Items",
      "Data",
      "Sources",
    ])
  })

  it("FR-54: a missing or mistyped section is invalid", () => {
    const { Items: _items, ...missing } = good
    expect(
      validateResult(format, JSON.stringify(missing))
    ).toBeNull()
    expect(
      validateResult(
        format,
        JSON.stringify({ ...good, Items: "x" })
      )
    ).toBeNull()
    expect(validateResult(format, "plain text")).toBeNull()
  })

  it("FR-56: output references need an app, a title and a link", () => {
    const ok = validateResult(
      "Summary: text",
      JSON.stringify({
        Summary: "s",
        references: [
          {
            app: "docs",
            title: "T",
            url: "https://example.com/t",
          },
        ],
      })
    )
    expect(ok?.references).toHaveLength(1)
    expect(
      validateResult(
        "Summary: text",
        JSON.stringify({
          Summary: "s",
          references: [{ app: "docs" }],
        })
      )
    ).toBeNull()
  })

  it("an unstructured format takes plain text as its one section", () => {
    expect(
      validateResult("A short list", "hello")?.sections
    ).toEqual([
      { name: "Result", type: "text", value: "hello" },
    ])
  })
})
