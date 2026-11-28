import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AgentControls } from "./agent-controls"

const push = vi.fn()
const refresh = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}))

afterEach(() => vi.unstubAllGlobals())

describe("AgentControls", () => {
  it("FR-22, FR-23: pausing and resuming call the endpoints of the agent", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", fetchMock)
    const { rerender } = render(
      <AgentControls agentId="a" paused={false} />
    )
    fireEvent.click(
      screen.getByRole("button", { name: "Pause agent" })
    )
    await waitFor(() => expect(refresh).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/agents/a/pause",
      { method: "POST" }
    )
    rerender(<AgentControls agentId="a" paused />)
    expect(
      screen.getByRole("button", { name: "Resume agent" })
    ).toBeVisible()
  })

  it("FR-24: deleting asks first and does nothing when kept", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", fetchMock)
    render(<AgentControls agentId="a" paused={false} />)
    fireEvent.click(
      screen.getByRole("button", { name: "Delete agent" })
    )
    expect(
      screen.getByRole("alertdialog")
    ).toHaveTextContent(
      "removes its schedule, runs, results and chat"
    )
    fireEvent.click(
      screen.getByRole("button", { name: "Keep agent" })
    )
    expect(fetchMock).not.toHaveBeenCalled()
    fireEvent.click(
      screen.getByRole("button", { name: "Delete agent" })
    )
    fireEvent.click(
      screen.getByRole("button", {
        name: "Delete permanently",
      })
    )
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/agents")
    )
  })
})
