import type { PerformActionResponse } from "@/lib/contracts"

// An adapter with no real app behind it: `noop` reads and `mutate` writes,
// anything else is refused. Both the gateway and the tests use it.
export const fakeAdapter = {
  app: "fake",
  kinds: { noop: "read", mutate: "write" } as Record<
    string,
    "read" | "write"
  >,
  perform(
    action: string,
    _args: Record<string, unknown>
  ): PerformActionResponse {
    if (action === "noop" || action === "mutate") {
      return { status: "performed", result: { ok: true } }
    }
    return {
      status: "refused",
      reason: `unknown action ${action}`,
    }
  },
}

export type Adapter = typeof fakeAdapter
