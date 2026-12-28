import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { TourInvite } from "./tour-invite"

describe("tour offer", () => {
  it("is shown once and stays away after Not now", () => {
    localStorage.clear()
    const first = render(<TourInvite />)
    fireEvent.click(
      screen.getByRole("button", { name: "Not now" })
    )
    expect(screen.queryByText("New here?")).toBeNull()
    first.unmount()
    render(<TourInvite />)
    expect(screen.queryByText("New here?")).toBeNull()
    expect(localStorage.getItem("tour-seen")).toBe("1")
  })
})
