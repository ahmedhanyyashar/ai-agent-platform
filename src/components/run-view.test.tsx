import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { axe } from "jest-axe"
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { RunView } from "./run-view"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

type Handler = (message?: MessageEvent) => void

// A stand-in for the browser's stream that the test drives by hand.
class FakeSource {
  static last: FakeSource
  handlers = new Map<string, Handler[]>()
  closed = false
  constructor(public url: string) {
    FakeSource.last = this
  }
  addEventListener(name: string, handler: Handler) {
    this.handlers.set(name, [
      ...(this.handlers.get(name) ?? []),
      handler,
    ])
  }
  close() {
    this.closed = true
  }
  emit(name: string, data?: unknown) {
    for (const h of this.handlers.get(name) ?? []) {
      h({ data: JSON.stringify(data) } as MessageEvent)
    }
  }
}

const event = (sequence: number, step = "fake.noop") => ({
  runId: "r",
  sequence,
  at: new Date().toISOString(),
  step,
  outcome: "started",
})

beforeEach(() => {
  vi.stubGlobal("EventSource", FakeSource)
})
afterEach(() => vi.unstubAllGlobals())

describe("RunView", () => {
  it("events appear without a reload, an interrupted stream is announced and resumes without duplicates", () => {
    render(<RunView runId="r" timeZone="UTC" />)
    const source = FakeSource.last
    act(() => source.emit("run-event", event(1)))
    expect(screen.getByText("fake.noop")).toBeVisible()

    act(() => source.emit("error"))
    expect(screen.getByRole("status")).toHaveTextContent(
      "connection was lost"
    )

    // the browser reconnects after the last event it saw; a repeat of an
    // event it already has is not shown twice
    act(() => {
      source.emit("run-event", event(1))
      source.emit("run-event", event(2, "fake.next"))
    })
    expect(screen.queryByRole("status")).toBeNull()
    expect(screen.getAllByText(/fake\./)).toHaveLength(2)
  })

  it("the viewer can pause and resume the updates", () => {
    render(<RunView runId="r" timeZone="UTC" />)
    const source = FakeSource.last
    act(() => source.emit("run-event", event(1)))
    fireEvent.click(
      screen.getByRole("button", { name: "Pause updates" })
    )
    act(() =>
      source.emit("run-event", event(2, "fake.next"))
    )
    expect(screen.getAllByText(/fake\./)).toHaveLength(1)
    fireEvent.click(
      screen.getByRole("button", { name: "Resume updates" })
    )
    expect(screen.getAllByText(/fake\./)).toHaveLength(2)
  })

  it("a failed run shows its explanation and one primary action", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          agentId: "a",
          agentVersion: 3,
          failureReason: "service_error",
          failureExplanation:
            "A platform service was unavailable during this run.",
          result: null,
        }),
      })
    )
    const { container } = render(
      <RunView runId="r" timeZone="UTC" />
    )
    act(() =>
      FakeSource.last.emit("status", { status: "failed" })
    )
    expect(
      await screen.findByText(
        /platform service was unavailable/
      )
    ).toBeVisible()
    expect(
      screen.getByRole("button", { name: "Run again" })
    ).toBeVisible()
    await waitFor(() =>
      expect(screen.getByText(/version 3/)).toBeVisible()
    )
    expect((await axe(container)).violations).toEqual([])
  })

  it("a failed run with steps that worked is partly completed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          agentId: "a",
          agentVersion: 3,
          failureReason: "service_error",
          failureExplanation: "A platform service stopped.",
          result: null,
        }),
      })
    )
    const { container } = render(
      <RunView runId="r" timeZone="UTC" />
    )
    act(() =>
      FakeSource.last.emit("run-event", {
        ...event(1),
        outcome: "succeeded",
      })
    )
    act(() =>
      FakeSource.last.emit("status", { status: "failed" })
    )
    expect(
      await screen.findByText("Partly completed")
    ).toBeVisible()
    expect(screen.getByText(/1 step worked/)).toBeVisible()
    expect((await axe(container)).violations).toEqual([])
  })

  it("a partly completed run shows the result it saved", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          agentId: "a",
          agentVersion: 3,
          failureReason: "service_error",
          failureExplanation: "A platform service stopped.",
          result: {
            sections: [
              {
                name: "Completed steps",
                type: "list",
                value: ["fake.noop: {}"],
              },
            ],
            references: [],
          },
        }),
      })
    )
    const { container } = render(
      <RunView runId="r" timeZone="UTC" />
    )
    act(() =>
      FakeSource.last.emit("run-event", {
        ...event(1),
        outcome: "succeeded",
      })
    )
    act(() =>
      FakeSource.last.emit("status", { status: "failed" })
    )
    expect(
      await screen.findByText("Completed steps")
    ).toBeVisible()
    expect(screen.getByText("fake.noop: {}")).toBeVisible()
    expect(
      screen.queryByText(/no result was saved/)
    ).toBeNull()
    expect((await axe(container)).violations).toEqual([])
  })

  it("a lost connection offers reconnecting instead of running again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          agentId: "a",
          agentVersion: 1,
          failureReason: "connection_invalid",
          failureExplanation:
            "Access to an app stopped working during this run.",
          result: null,
        }),
      })
    )
    render(<RunView runId="r" timeZone="UTC" />)
    act(() =>
      FakeSource.last.emit("status", { status: "failed" })
    )
    expect(
      await screen.findByRole("link", {
        name: "Reconnect the app",
      })
    ).toHaveAttribute("href", "/apps")
    expect(
      screen.queryByRole("button", { name: "Run again" })
    ).toBeNull()
  })
})

describe("RunView cancel", () => {
  it("a running run offers cancel, an ended one does not", () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true })
    vi.stubGlobal("fetch", fetchMock)
    render(<RunView runId="r" timeZone="UTC" />)
    act(() =>
      FakeSource.last.emit("status", { status: "running" })
    )
    fireEvent.click(
      screen.getByRole("button", { name: "Cancel run" })
    )
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/runs/r/cancel",
      { method: "POST" }
    )
    act(() =>
      FakeSource.last.emit("status", {
        status: "cancelled",
      })
    )
    expect(
      screen.queryByRole("button", { name: "Cancel run" })
    ).toBeNull()
  })

  it("a finished run holds no place for a cancel button, one watched to its end does", () => {
    const place = () => document.querySelector(".min-w-32")
    const { unmount } = render(
      <RunView runId="r" timeZone="UTC" />
    )
    act(() =>
      FakeSource.last.emit("status", {
        status: "completed",
      })
    )
    expect(place()).toBeNull()
    unmount()

    render(<RunView runId="r" timeZone="UTC" />)
    act(() =>
      FakeSource.last.emit("status", { status: "running" })
    )
    act(() =>
      FakeSource.last.emit("status", {
        status: "completed",
      })
    )
    expect(place()).not.toBeNull()
  })
})
