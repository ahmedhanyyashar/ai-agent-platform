import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { axe } from "jest-axe"
import { describe, expect, it } from "vitest"

import { ResultSections } from "./result-sections"

describe("ResultSections", () => {
  it("FR-55, FR-56: renders lists, tables, links and produced items", async () => {
    const { container } = render(
      <ResultSections
        result={{
          sections: [
            {
              name: "Items",
              type: "list",
              value: ["one", "two"],
            },
            {
              name: "Data",
              type: "table",
              value: { columns: ["x"], rows: [["1"]] },
            },
            {
              name: "Sources",
              type: "links",
              value: [
                {
                  title: "Doc",
                  url: "https://example.com/d",
                },
              ],
            },
          ],
          references: [
            {
              app: "docs",
              title: "Report",
              url: "https://example.com/r",
            },
          ],
        }}
      />
    )
    expect(
      screen.getAllByRole("listitem").length
    ).toBeGreaterThan(3)
    expect(
      screen.getByRole("columnheader", { name: "x" })
    ).toBeVisible()
    expect(
      screen.getByRole("link", { name: "Report" })
    ).toHaveAttribute("href", "https://example.com/r")
    expect((await axe(container)).violations).toEqual([])
  })

  it("CR-18: a long section collapses and expands", () => {
    const items = Array.from(
      { length: 20 },
      (_, i) => `item ${i}`
    )
    render(
      <ResultSections
        result={{
          sections: [
            { name: "Big", type: "list", value: items },
          ],
          references: [],
        }}
      />
    )
    const toggle = screen.getByRole("button", {
      name: "Expand Big",
    })
    expect(toggle).toHaveAttribute("aria-expanded", "false")
    fireEvent.click(toggle)
    expect(
      screen.getByRole("button", { name: "Collapse Big" })
    ).toHaveAttribute("aria-expanded", "true")
  })
})
