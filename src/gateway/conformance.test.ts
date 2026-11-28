import { describe, expect, it } from "vitest"

import { githubAdapter } from "@/modules/adapters/adapters/github"
import type { Adapter } from "@/modules/adapters/contract"
import { sampleAdapters } from "@/modules/adapters/sample"

import { fakeAdapter } from "./fake-adapter"

type Checked = Pick<
  Adapter,
  "app" | "actions" | "requiresCredential" | "perform"
>

// The conformance checks every adapter passes (NFR-14): each action is
// unique, marked read or write with a permission, and an unknown action is
// refused before any call to the app.
const adapters: Checked[] = [
  fakeAdapter,
  githubAdapter({ clientId: "", clientSecret: "" }),
  ...sampleAdapters,
]

describe.each(adapters)("adapter $app", (adapter) => {
  it("NFR-14: declares unique actions, each read or write with a permission", () => {
    const ids = adapter.actions.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const action of adapter.actions) {
      expect(["read", "write"]).toContain(action.kind)
      expect(action.permission).toBeTruthy()
    }
  })

  it("NFR-14: refuses an unknown action without calling the app", async () => {
    let calls = 0
    const outcome = await adapter.perform({
      action: "no_such_action",
      arguments: { repository: "o/r" },
      credential: adapter.requiresCredential
        ? "token"
        : null,
      fetch: (async () => {
        calls += 1
        return Response.json([])
      }) as unknown as typeof fetch,
    })
    expect(outcome.status).toBe("refused")
    expect(calls).toBe(0)
  })
})
