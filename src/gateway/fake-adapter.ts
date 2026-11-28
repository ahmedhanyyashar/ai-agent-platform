import type { Adapter } from "@/modules/adapters/contract"

// An adapter with no real app behind it: `noop` reads and `mutate` writes,
// anything else is refused. Both the gateway and the tests use it.
export const fakeAdapter: Pick<
  Adapter,
  "app" | "actions" | "requiresCredential" | "perform"
> = {
  app: "fake",
  requiresCredential: false,
  actions: [
    {
      id: "noop",
      description: "Does nothing",
      kind: "read",
      permission: "fake.read",
    },
    {
      id: "mutate",
      description: "Changes nothing, but counts as a write",
      kind: "write",
      permission: "fake.write",
    },
  ],
  async perform({ action }) {
    return action === "noop" || action === "mutate"
      ? { status: "performed", result: { ok: true } }
      : {
          status: "refused",
          reason: `unknown action ${action}`,
        }
  },
}
