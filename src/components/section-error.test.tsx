import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { axe } from "jest-axe"
import { expect, it, vi } from "vitest"

import { SectionError } from "./section-error"

const refresh = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}))

it("a section that could not load names itself and offers Try again", async () => {
  const { container } = render(
    <SectionError name="Needs attention" />
  )
  expect(
    screen.getByText("Needs attention could not be loaded.")
  ).toBeVisible()
  fireEvent.click(screen.getByText("Try again"))
  expect(refresh).toHaveBeenCalled()
  expect((await axe(container)).violations).toEqual([])
})
