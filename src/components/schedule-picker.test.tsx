import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { axe } from "jest-axe"
import { useState } from "react"
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import type { Schedule } from "@/lib/contracts"

import { SchedulePicker } from "./schedule-picker"

function Harness() {
  const [value, setValue] = useState<Schedule>({
    kind: "manual",
  })
  return (
    <SchedulePicker value={value} onChange={setValue} />
  )
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        timezone: "Europe/Berlin",
        times: ["2026-12-02T08:00:00.000Z"],
      }),
    })
  )
})
afterEach(() => vi.unstubAllGlobals())

describe("SchedulePicker", () => {
  it("DS-14, FR-33: choosing weekly days restates the schedule and shows the next due times", async () => {
    const { container } = render(<Harness />)
    expect(
      screen.getByText("Runs only when you start it.")
    ).toBeVisible()
    fireEvent.change(screen.getByLabelText("How often"), {
      target: { value: "weekly" },
    })
    fireEvent.click(screen.getByLabelText("Wednesday"))
    expect(
      screen.getByText(
        "Runs every Monday, Wednesday at 09:00."
      )
    ).toBeVisible()
    await waitFor(() =>
      expect(
        screen.getByText(/Next due times/)
      ).toBeVisible()
    )
    expect((await axe(container)).violations).toEqual([])
  })
})
