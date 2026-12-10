import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { axe } from "jest-axe"
import { expect, it, vi } from "vitest"

import { AgentCardMenu } from "./agent-card-menu"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}))

it("the menu lists Edit setup, Pause, Ask about its work and Delete last", async () => {
  const { baseElement } = render(
    <AgentCardMenu
      agentId="a1"
      name="Digest"
      paused={false}
    />
  )
  fireEvent.keyDown(
    screen.getByRole("button", { name: "Menu for Digest" }),
    { key: "Enter" }
  )
  const items = (
    await screen.findAllByRole("menuitem")
  ).map((i) => i.textContent)
  expect(items).toEqual([
    "Edit setup",
    "Pause",
    "Ask about its work",
    "Delete agent",
  ])
  // a lone portal has no landmark; the page audit covers regions
  const result = await axe(baseElement, {
    rules: { region: { enabled: false } },
  })
  expect(result.violations).toEqual([])
  fireEvent.click(screen.getByText("Delete agent"))
  expect(
    await screen.findByRole("alertdialog")
  ).toHaveTextContent("Delete Digest?")
})
