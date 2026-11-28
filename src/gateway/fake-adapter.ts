import type { PerformActionResponse } from "@/lib/contracts"

// An adapter with no real app behind it: `noop` succeeds, anything else is
// refused. Both the gateway and the tests use it.
export const fakeAdapter = {
  app: "fake",
  perform(
    action: string,
    _args: Record<string, unknown>
  ): PerformActionResponse {
    if (action === "noop") {
      return { status: "performed", result: { ok: true } }
    }
    return {
      status: "refused",
      reason: `unknown action ${action}`,
    }
  },
}

export type Adapter = typeof fakeAdapter
