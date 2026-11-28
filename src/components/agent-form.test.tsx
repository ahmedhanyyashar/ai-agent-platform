import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { axe } from "jest-axe"
import { describe, expect, it, vi } from "vitest"

import { AgentForm, type AgentValues } from "./agent-form"

const initial: AgentValues = {
  name: "Digest",
  description: "",
  objective: "",
  instructions: "List pull requests",
  outputFormat: "A list",
  schedule: { kind: "manual" },
  skills: [{ app: "github", actions: ["list_issues"] }],
}

describe("AgentForm", () => {
  it("FR-21: an empty required field marks the field, moves focus and does not save", async () => {
    const onSubmit = vi.fn()
    render(
      <AgentForm
        initial={initial}
        submitLabel="Save"
        onSubmit={onSubmit}
      />
    )
    fireEvent.click(screen.getByText("Save"))
    const objective = screen.getByLabelText("Objective")
    expect(objective).toHaveAttribute(
      "aria-invalid",
      "true"
    )
    expect(objective).toHaveFocus()
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Objective is required."
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("PAT-3: saves the edited values and removes a skill", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const { container } = render(
      <AgentForm
        initial={{ ...initial, objective: "Summarise" }}
        submitLabel="Save"
        onSubmit={onSubmit}
      />
    )
    fireEvent.click(screen.getByText("Remove github"))
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Renamed" },
    })
    fireEvent.click(screen.getByText("Save"))
    await vi.waitFor(() =>
      expect(onSubmit).toHaveBeenCalled()
    )
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      name: "Renamed",
      skills: [],
    })
    expect((await axe(container)).violations).toEqual([])
  })
})
