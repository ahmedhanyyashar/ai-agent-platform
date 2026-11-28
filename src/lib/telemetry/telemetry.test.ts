import { describe, expect, it } from "vitest"

import { canaries } from "../../../tests/support/canaries"
import { withCorrelation } from "./correlation"
import { createLogger } from "./logger"
import { redact } from "./redact"

describe("redact", () => {
  it("NFR-7: removes seeded credentials from keys and text", () => {
    const seeded = canaries()
    const out = JSON.stringify(
      redact({
        apiKey: seeded.token,
        headers: { authorization: seeded.bearer },
        error: new Error(
          `failed with ${seeded.bearer} at postgres://root:${seeded.password}@db/x`
        ),
        note: `key ${seeded.token}`,
      })
    )
    for (const value of [
      seeded.token,
      seeded.bearer,
      seeded.password,
    ]) {
      expect(out).not.toContain(value)
    }
  })

  it("NFR-7: removes content fields and keeps plain facts", () => {
    const seeded = canaries()
    const out = redact({
      prompt: seeded.content,
      nested: {
        content: seeded.content,
        step: "fake.noop",
      },
    })
    expect(JSON.stringify(out)).not.toContain(
      seeded.content
    )
    expect(out).toMatchObject({
      nested: { step: "fake.noop" },
    })
  })
})

describe("logger", () => {
  it("NFR-15: every entry carries the correlation ids in progress", () => {
    const lines: string[] = []
    const log = createLogger({ app: "test" }, "info", (l) =>
      lines.push(l)
    )
    withCorrelation(
      { requestId: "req-1", runId: "run-1" },
      () => {
        log.info("first")
        withCorrelation({ accountId: "acc-1" }, () =>
          log.info("second")
        )
      }
    )
    log.debug("below the level")
    const [first, second] = lines.map((l) => JSON.parse(l))
    expect(lines).toHaveLength(2)
    expect(first).toMatchObject({
      requestId: "req-1",
      runId: "run-1",
    })
    expect(second).toMatchObject({
      requestId: "req-1",
      runId: "run-1",
      accountId: "acc-1",
    })
  })
})
