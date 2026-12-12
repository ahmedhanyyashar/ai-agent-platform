import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { catchError, type ErrorInfo } from "next/error"
import { describe, expect, it, vi } from "vitest"

import { ErrorState } from "./error-state"

function Broken(): never {
  throw Object.assign(new Error("render failed"), {
    digest: "abc123",
  })
}

describe("ErrorState", () => {
  it("UX: a thrown render error shows the boundary's message and next actions, not a blank page", () => {
    const retry = vi.fn()
    const Boundary = catchError(
      (
        _: { children: React.ReactNode },
        info: ErrorInfo
      ) => (
        <ErrorState
          error={info.error}
          retry={() => {
            retry()
            info.retry()
          }}
        />
      )
    )
    vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <Boundary>
        <Broken />
      </Boundary>
    )
    expect(screen.getByRole("alert")).toHaveTextContent(
      "the page could not be shown"
    )
    expect(
      screen.getByRole("link", { name: "Back to home" })
    ).toHaveAttribute("href", "/")
    expect(
      screen.getByRole("link", { name: "Sign in" })
    ).toHaveAttribute("href", "/sign-in")
    expect(screen.getByText("abc123")).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: "Try again" })
    )
    expect(retry).toHaveBeenCalled()
  })
})
