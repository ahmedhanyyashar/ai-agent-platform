import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

const posthog = vi.hoisted(() => ({
  init: vi.fn(),
  register: vi.fn(),
  capture: vi.fn(),
}))
vi.mock("posthog-js", () => ({ default: posthog }))

async function load() {
  vi.resetModules()
  return import("./analytics")
}

describe("analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("does nothing without a key", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "")
    const { track, trackPageview } = await load()
    track("run_start")
    trackPageview("/runs")
    await new Promise((r) => setTimeout(r, 10))
    expect(posthog.init).not.toHaveBeenCalled()
    expect(posthog.capture).not.toHaveBeenCalled()
  })

  it("posts an event with the product property, in memory", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test")
    vi.stubEnv(
      "NEXT_PUBLIC_POSTHOG_HOST",
      "http://localhost:9999"
    )
    const { track } = await load()
    track("run_finish", { status: "completed" })
    await vi.waitFor(() =>
      expect(posthog.capture).toHaveBeenCalledWith(
        "run_finish",
        { status: "completed" }
      )
    )
    const options = posthog.init.mock.calls[0][1]
    expect(options).toMatchObject({
      api_host: "http://localhost:9999",
      cookieless_mode: "always",
      person_profiles: "never",
      autocapture: false,
      request_batching: false,
      disable_session_recording: true,
    })
    expect(posthog.register).toHaveBeenCalledWith({
      product: "ai-agent-platform",
    })
  })

  it("masks everything when replay is on", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test")
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_REPLAY", "1")
    const { track } = await load()
    track("run_start")
    await vi.waitFor(() =>
      expect(posthog.init).toHaveBeenCalled()
    )
    expect(posthog.init.mock.calls[0][1]).toMatchObject({
      disable_session_recording: false,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "*",
      },
    })
  })

  it("replaces ids in page paths", async () => {
    const { pagePath } = await load()
    expect(
      pagePath("/runs/123e4567-e89b-12d3-a456-426614174000")
    ).toBe("/runs/:id")
  })

  it("strips ids from every url property sent", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test")
    const { track } = await load()
    track("run_start")
    await vi.waitFor(() =>
      expect(posthog.init).toHaveBeenCalled()
    )
    const beforeSend = posthog.init.mock.calls[0][1]
      .before_send as (e: {
      event: string
      properties: Record<string, unknown>
    }) => { properties: Record<string, unknown> }
    const keys = [
      "$current_url",
      "$pathname",
      "$referrer",
      "$initial_current_url",
      "$initial_pathname",
      "$initial_referrer",
      "$session_entry_url",
      "$session_entry_pathname",
      "$session_entry_referrer",
      "$prev_pageview_pathname",
      "$external_click_url",
    ]
    const cases = [
      [
        "https://x.test/runs/123e4567-e89b-12d3-a456-426614174000",
        "https://x.test/runs/:id",
      ],
      [
        "https://x.test/agents/42/runs/7",
        "https://x.test/agents/:id/runs/:id",
      ],
      ["/runs/42?tab=steps", "/runs/:id?tab=steps"],
      ["/runs/42#top", "/runs/:id#top"],
    ]
    for (const [input, expected] of cases) {
      const out = beforeSend({
        event: "$pageview",
        properties: Object.fromEntries(
          keys.map((k) => [k, input])
        ),
      })
      for (const k of keys)
        expect(out.properties[k], k).toBe(expected)
    }
  })

  it("keeps paths without ids", async () => {
    const { pagePath } = await load()
    expect(pagePath("/agents/new")).toBe("/agents/new")
    expect(pagePath("https://x.test/v2/runs")).toBe(
      "https://x.test/v2/runs"
    )
  })
})
