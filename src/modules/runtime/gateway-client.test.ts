import { describe, expect, it } from "vitest"

import { createGatewayClient } from "./gateway-client"

// a fetch that never answers until its request is aborted
const hangingFetch = ((_url: unknown, init?: RequestInit) =>
  new Promise((_, reject) =>
    init?.signal?.addEventListener("abort", () =>
      reject(new DOMException("aborted", "AbortError"))
    )
  )) as typeof fetch

describe("gateway client", () => {
  it("abandons an action in flight when its signal aborts", async () => {
    const client = createGatewayClient(
      "http://gateway.test",
      "credential",
      hangingFetch
    )
    const lease = new AbortController()
    const pending = client.perform(
      {
        runToken: "t",
        app: "fake",
        action: "noop",
        arguments: {},
        idempotencyKey: "k",
      },
      lease.signal
    )
    lease.abort()
    await expect(pending).rejects.toThrow("aborted")
  })

  it("abandons a token request in flight when its signal aborts", async () => {
    const client = createGatewayClient(
      "http://gateway.test",
      "credential",
      hangingFetch
    )
    const lease = new AbortController()
    const pending = client.issueToken("run", lease.signal)
    lease.abort()
    await expect(pending).rejects.toThrow("aborted")
  })
})
