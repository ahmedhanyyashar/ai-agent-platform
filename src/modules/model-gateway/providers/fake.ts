import type {
  ProviderReply,
  ReasoningProvider,
} from "./interface"

// A provider for tests and local development. Each call takes the next
// scripted step (the last repeats): a reply, a delay then a reply, or a
// failure.
export type FakeStep =
  | {
      text: string
      tokens?: number
      delayMs?: number
      actions?: { name: string; arguments?: unknown }[]
    }
  | { fail: string }

export function fakeProvider(steps: FakeStep[]) {
  const provider: ReasoningProvider & {
    calls: number
    seen: string[]
  } = {
    calls: 0,
    seen: [],
    async generate(request, signal) {
      provider.calls += 1
      provider.seen.push(
        request.messages.map((m) => m.content).join("\n")
      )
      const step =
        steps[Math.min(provider.calls, steps.length) - 1]
      if ("fail" in step) throw new Error(step.fail)
      const delayMs = step.delayMs
      if (delayMs) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, delayMs)
          signal.addEventListener("abort", () => {
            clearTimeout(timer)
            reject(new Error("aborted"))
          })
        })
      }
      const tokens = step.tokens ?? 10
      return {
        text: step.text,
        actionRequests: (step.actions ?? []).map((a) => ({
          name: a.name,
          arguments: a.arguments ?? {},
        })),
        usage: {
          inputTokens: tokens,
          outputTokens: tokens,
        },
      } satisfies ProviderReply
    },
  }
  return provider
}
