import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react"
import { axe } from "jest-axe"
import Link from "next/link"
import { describe, expect, it, vi } from "vitest"

import { AgentForm, type AgentValues } from "./agent-form"

const push = vi.fn()
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}))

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
  it("an empty required field marks the field, moves focus and does not save", async () => {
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

  it("saves the edited values and removes a skill", async () => {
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

  it("a schedule the server refuses is marked, focused and explained beside it", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          ok: true,
          timezone: "UTC",
          times: [],
        })
      )
    )
    const onSubmit = vi.fn().mockResolvedValue({
      fields: ["schedule"],
      message: "That date and time are in the past.",
    })
    render(
      <AgentForm
        initial={{
          ...initial,
          objective: "Summarise",
          schedule: {
            kind: "once",
            at: "2001-01-01T09:00",
          },
        }}
        submitLabel="Save"
        onSubmit={onSubmit}
      />
    )
    fireEvent.click(screen.getByText("Save"))
    const at = screen.getByLabelText("Date and time")
    await vi.waitFor(() => expect(at).toHaveFocus())
    expect(at).toHaveAttribute("aria-invalid", "true")
    expect(
      screen.getByText(
        "That date and time are in the past."
      )
    ).toHaveAttribute("id", "schedule-error")
    vi.unstubAllGlobals()
  })

  it("asks in a dialog before a link leaves unsaved changes", async () => {
    render(
      <>
        <Link href="/agents">Agents</Link>
        <AgentForm
          initial={initial}
          submitLabel="Save"
          onSubmit={vi.fn()}
        />
      </>
    )
    fireEvent.click(screen.getByText("Agents"))
    expect(screen.queryByRole("alertdialog")).toBeNull()
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Renamed" },
    })
    fireEvent.click(screen.getByText("Agents"))
    const dialog = await screen.findByRole("alertdialog")
    expect(dialog).toHaveTextContent(
      "Leave without saving?"
    )
    expect(push).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText("Leave"))
    expect(push).toHaveBeenCalledWith("/agents")
  })
})
