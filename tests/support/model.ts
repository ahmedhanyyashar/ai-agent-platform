import { simulateReadableStream } from "ai"
import { MockLanguageModelV4 } from "ai/test"

// A scripted language model for tests, built on the AI SDK's mock. Each call
// takes the next step (the last repeats): a reply, a delay then a reply, or
// a failure. `calls` counts the calls and `seen` holds the prompt text of
// each.
export type FakeStep =
  | {
      text: string
      tokens?: number
      // separate counts; each defaults to `tokens`
      inputTokens?: number
      outputTokens?: number
      delayMs?: number
      actions?: { name: string; arguments?: unknown }[]
    }
  | { fail: string }

const tools = (name: string) => name.replace(".", "__")

export function fakeModel(
  steps: FakeStep[],
  modelId = "mock-model-id"
) {
  const state = { calls: 0, seen: [] as string[] }

  async function next(options: {
    prompt: unknown
    abortSignal?: AbortSignal
  }) {
    state.calls += 1
    state.seen.push(JSON.stringify(options.prompt))
    const step =
      steps[Math.min(state.calls, steps.length) - 1]
    if ("fail" in step) throw new Error(step.fail)
    if (step.delayMs) {
      const signal = options.abortSignal
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, step.delayMs)
        signal?.addEventListener("abort", () => {
          clearTimeout(timer)
          reject(new Error("aborted"))
        })
      })
    }
    const tokens = step.tokens ?? 10
    const input = step.inputTokens ?? tokens
    const output = step.outputTokens ?? tokens
    const usage = {
      inputTokens: {
        total: input,
        noCache: input,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: {
        total: output,
        text: output,
        reasoning: undefined,
      },
    }
    const calls = (step.actions ?? []).map((a, i) => ({
      toolCallId: `call-${state.calls}-${i}`,
      toolName: tools(a.name),
      input: JSON.stringify(a.arguments ?? {}),
    }))
    return { step, usage, calls }
  }

  const model = new MockLanguageModelV4({
    modelId,
    doGenerate: async (options) => {
      const { step, usage, calls } = await next(options)
      return {
        content: [
          ...(step.text
            ? [{ type: "text" as const, text: step.text }]
            : []),
          ...calls.map((c) => ({
            type: "tool-call" as const,
            ...c,
          })),
        ],
        finishReason: {
          unified: calls.length ? "tool-calls" : "stop",
          raw: undefined,
        } as const,
        usage,
        warnings: [],
      }
    },
    doStream: async (options) => {
      const { step, usage, calls } = await next(options)
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start" as const, id: "t" },
            ...step.text
              .split(/(?<= )/)
              .filter(Boolean)
              .map((delta) => ({
                type: "text-delta" as const,
                id: "t",
                delta,
              })),
            { type: "text-end" as const, id: "t" },
            ...calls.map((c) => ({
              type: "tool-call" as const,
              ...c,
            })),
            {
              type: "finish" as const,
              finishReason: {
                unified: calls.length
                  ? "tool-calls"
                  : "stop",
                raw: undefined,
              } as const,
              usage,
            },
          ],
        }),
      }
    },
  })
  return Object.defineProperties(model, {
    calls: { get: () => state.calls },
    seen: { get: () => state.seen },
  }) as typeof model & { calls: number; seen: string[] }
}
