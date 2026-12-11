import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { AppIcon } from "./app-icon"

describe("AppIcon", () => {
  it("draws the inline mark for GitHub and Notion", () => {
    for (const app of ["github", "notion"]) {
      const { container, unmount } = render(
        <AppIcon app={app} name={app} />
      )
      expect(
        container.querySelector("svg path")
      ).not.toBeNull()
      unmount()
    }
  })

  it("falls back to the initial for any other app", () => {
    const { container } = render(
      <AppIcon app="slack" name="Slack" />
    )
    expect(container.querySelector("svg")).toBeNull()
    expect(container.textContent).toBe("S")
  })
})
