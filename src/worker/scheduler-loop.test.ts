import { describe, expect, it, vi } from "vitest"

import type { Database } from "@/lib/data-access"

const tick = vi.fn()
vi.mock("@/modules/runs", () => ({
  tick: (...args: unknown[]) => tick(...args),
  purgeExpired: vi.fn(),
  reconcile: vi.fn(async () => ({ gaps: [] })),
}))

const { schedulerLoop } = await import("./scheduler-loop")

describe("schedulerLoop", () => {
  it("backs off to the cap and reports an outage once", async () => {
    // four failures, then the database answers
    let calls = 0
    tick.mockImplementation(async () => {
      calls += 1
      if (calls <= 4)
        throw new Error("connect ECONNREFUSED")
    })
    const stop = new AbortController()
    const waits: number[] = []
    const onError = vi.fn()
    const onRecovered = vi.fn()

    await schedulerLoop({
      db: {} as Database,
      signal: stop.signal,
      everyMs: 15_000,
      maxBackoffMs: 120_000,
      onError,
      onRecovered,
      wait: async (ms) => {
        waits.push(ms)
        if (waits.length === 6) stop.abort()
      },
    })

    // 30 s, 60 s, 120 s, 120 s while failing; 15 s once it answers
    expect(waits).toEqual([
      30_000, 60_000, 120_000, 120_000, 15_000, 15_000,
    ])
    expect(onError).toHaveBeenCalledTimes(1)
    expect(onRecovered).toHaveBeenCalledTimes(1)
  })
})
