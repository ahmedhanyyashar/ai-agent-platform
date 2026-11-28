import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ChatThread } from "./chat-thread"

afterEach(() => vi.unstubAllGlobals())

const thread = { json: async () => ({ messages: [] }) }

describe("ChatThread", () => {
  it("PAT-10, FR-59: it says chat only reads and shows the reply to a message", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(thread)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          reply: "My objective is the digest.",
        }),
      })
    vi.stubGlobal("fetch", fetchMock)
    render(<ChatThread agentId="a" />)
    expect(
      await screen.findByText(
        /Chat only reads from your apps/
      )
    ).toBeVisible()
    fireEvent.change(screen.getByLabelText("Message"), {
      target: { value: "What is your objective?" },
    })
    fireEvent.click(
      screen.getByRole("button", { name: "Send" })
    )
    expect(
      await screen.findByText(/My objective is the digest/)
    ).toBeVisible()
  })

  it("a failed send names the problem and keeps the text for a retry", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(thread)
        .mockResolvedValueOnce({
          ok: false,
          json: async () => ({
            message:
              "The reasoning service is not available right now.",
          }),
        })
    )
    render(<ChatThread agentId="a" />)
    const field = await screen.findByLabelText("Message")
    fireEvent.change(field, { target: { value: "Hello" } })
    fireEvent.click(
      screen.getByRole("button", { name: "Send" })
    )
    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("not available right now")
    await waitFor(() => expect(field).toHaveValue("Hello"))
    expect(
      screen.getByRole("button", { name: "Retry" })
    ).toBeVisible()
  })
})
