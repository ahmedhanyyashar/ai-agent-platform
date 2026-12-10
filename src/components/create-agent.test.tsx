import { render, screen } from "@testing-library/react"
import { axe } from "jest-axe"
import { describe, expect, it, vi } from "vitest"

import { CreateAgent } from "./create-agent"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe("CreateAgent", () => {
  it("at the agents quota says so before any typing and offers no form", async () => {
    const { container } = render(
      <CreateAgent agentLimit={10} />
    )
    expect(
      screen.getByText(/agents quota is 10/)
    ).toBeVisible()
    expect(
      screen.getByRole("link", {
        name: "Go to your agents",
      })
    ).toHaveAttribute("href", "/agents")
    expect(
      screen.queryByLabelText(/What should/)
    ).toBeNull()
    expect((await axe(container)).violations).toEqual([])
  })

  it("below the quota shows the prompt", () => {
    render(<CreateAgent />)
    expect(
      screen.getByLabelText("What should the agent do?")
    ).toBeVisible()
  })
})
