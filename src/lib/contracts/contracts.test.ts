import { describe, expect, it } from "vitest"

import {
  apiError,
  performActionRequest,
  performActionResponse,
  requestRunBody,
  runEvent,
} from "./index"

const id = "7b0c3a0e-6b1f-4c5e-9a3e-1f2d3c4b5a69"

describe("contracts", () => {
  it("accepts valid examples", () => {
    expect(requestRunBody.parse({ agentId: id })).toEqual({
      agentId: id,
    })
    expect(
      runEvent.parse({
        runId: id,
        sequence: 1,
        at: "2026-01-01T00:00:00Z",
        step: "start",
        outcome: "started",
      }).sequence
    ).toBe(1)
    expect(
      apiError.parse({
        reason: "timed_out",
        message: "Too slow",
      }).reason
    ).toBe("timed_out")
    expect(
      performActionRequest.parse({
        runToken: "t",
        app: "mail",
        action: "read",
        arguments: {},
        idempotencyKey: "k",
      }).app
    ).toBe("mail")
    expect(
      performActionResponse.parse({
        status: "refused",
        reason: "no",
      }).status
    ).toBe("refused")
  })

  it("rejects invalid examples", () => {
    expect(() =>
      requestRunBody.parse({ agentId: "x" })
    ).toThrow()
    expect(() =>
      runEvent.parse({ runId: id, sequence: 0 })
    ).toThrow()
    expect(() =>
      apiError.parse({ reason: "mystery", message: "?" })
    ).toThrow()
    expect(() =>
      performActionResponse.parse({ status: "refused" })
    ).toThrow()
  })
})
