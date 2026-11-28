import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { DisconnectApp } from "./disconnect-app"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}))
afterEach(() => vi.unstubAllGlobals())

describe("DisconnectApp", () => {
  it("FR-29: disconnecting asks first and then calls the endpoint", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", fetchMock)
    render(<DisconnectApp app="github" name="GitHub" />)
    fireEvent.click(
      screen.getByRole("button", {
        name: "Disconnect GitHub",
      })
    )
    expect(
      screen.getByRole("alertdialog")
    ).toHaveTextContent("need a connection again")
    fireEvent.click(
      screen.getByRole("button", {
        name: "Disconnect permanently",
      })
    )
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/connections/github",
      { method: "DELETE" }
    )
  })
})
