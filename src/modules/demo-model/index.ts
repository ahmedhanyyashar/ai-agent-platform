import type { LanguageModel } from "ai"

import { demoReply } from "./reply"

export * from "./reply"

type Model = Extract<
  LanguageModel,
  { specificationVersion: "v4" }
>
type Options = Parameters<Model["doGenerate"]>[0]

// Tool names carry `__` where an action name has its dot
function call(options: Options) {
  const textOf = (content: unknown) =>
    typeof content === "string"
      ? content
      : (content as { type: string; text?: string }[])
          .map((part) => part.text ?? "")
          .join("")
  return demoReply({
    system: options.prompt
      .filter((m) => m.role === "system")
      .map((m) => textOf(m.content))
      .join("\n\n"),
    asked: options.prompt
      .filter((m) => m.role === "user")
      .map((m) => textOf(m.content)),
    actions: (options.tools ?? []).map((t) =>
      t.name.replace("__", ".")
    ),
  })
}

let made = 0

function answer(options: Options) {
  const reply = call(options)
  const content =
    "text" in reply
      ? [{ type: "text" as const, text: reply.text }]
      : reply.actions.map((action) => ({
          type: "tool-call" as const,
          toolCallId: `demo-${++made}`,
          toolName: action.name.replace(".", "__"),
          input: JSON.stringify(action.arguments),
        }))
  const none = {
    total: 0,
    noCache: 0,
    cacheRead: undefined,
    cacheWrite: undefined,
  }
  return {
    content,
    finishReason: {
      unified:
        "text" in reply
          ? ("stop" as const)
          : ("tool-calls" as const),
      raw: undefined,
    },
    usage: {
      inputTokens: none,
      outputTokens: {
        total: 0,
        text: 0,
        reasoning: undefined,
      },
    },
  }
}

// The reasoning service of demo accounts: no provider, no key and no cost,
// so the demo works however the live service is doing.
export function demoModel(): Model {
  return {
    specificationVersion: "v4",
    provider: "demo",
    modelId: "demo-script",
    supportedUrls: {},
    async doGenerate(options) {
      return { ...answer(options), warnings: [] }
    },
    async doStream(options) {
      const { content, finishReason, usage } =
        answer(options)
      return {
        stream: new ReadableStream({
          start(controller) {
            for (const part of content) {
              if (part.type === "tool-call") {
                controller.enqueue(part)
                continue
              }
              controller.enqueue({
                type: "text-start",
                id: "demo",
              })
              for (const delta of part.text.split(
                /(?<=\s)/
              )) {
                controller.enqueue({
                  type: "text-delta",
                  id: "demo",
                  delta,
                })
              }
              controller.enqueue({
                type: "text-end",
                id: "demo",
              })
            }
            controller.enqueue({
              type: "finish",
              finishReason,
              usage,
            })
            controller.close()
          },
        }),
      }
    },
  }
}
