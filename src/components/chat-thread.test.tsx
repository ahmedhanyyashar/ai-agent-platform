import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ChatThread } from "./chat-thread"

afterEach(() => vi.unstubAllGlobals())

const thread = {
  ok: true,
  json: async () => ({ messages: [] }),
}

// the UI message stream of an answer, as the service sends it
function streamed(...deltas: string[]) {
  const chunks = [
    { type: "start" },
    { type: "text-start", id: "r" },
    ...deltas.map((delta) => ({
      type: "text-delta",
      id: "r",
      delta,
    })),
    { type: "text-end", id: "r" },
    { type: "finish" },
  ]
  return new Response(
    chunks
      .map((c) => `data: ${JSON.stringify(c)}\n\n`)
      .join("") + "data: [DONE]\n\n",
    { headers: { "content-type": "text/event-stream" } }
  )
}

describe("ChatThread", () => {
  it("PAT-10, FR-59: it says chat only reads and shows the reply as it arrives", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(thread)
        .mockResolvedValueOnce(
          streamed("My objective ", "is the digest.")
        )
    )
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
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              message:
                "The reasoning service is not available right now.",
            }),
            { status: 503 }
          )
        )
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
