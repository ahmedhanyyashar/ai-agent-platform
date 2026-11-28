import type {
  ActionDefinition,
  Message,
} from "@/modules/model-gateway"

export type RunConfiguration = {
  name: string
  objective: string
  instructions: string
  outputFormat: string
}

// What the model sees for a run: the agent's configuration version and the
// actions its snapshot permits, nothing else (BR-3, TH-20).
export function buildContext(
  config: RunConfiguration,
  snapshot: readonly string[]
): { messages: Message[]; actions: ActionDefinition[] } {
  return {
    messages: [
      {
        role: "system",
        content: [
          `You are the agent "${config.name}".`,
          `Objective: ${config.objective}`,
          `Instructions: ${config.instructions}`,
          `Write your final answer as JSON with one key per section of this output format (text: a string, list: an array of strings, table: {columns, rows}, links: an array of {title, url}); add "references" ([{app, title, url}]) for items you produced in apps:`,
          config.outputFormat,
          "Request an action only from the list you are given; when you have what you need, answer without requesting one.",
        ].join("\n"),
      },
      { role: "user", content: "Run now." },
    ],
    actions: snapshot.map((name) => ({
      name,
      description: `Perform ${name.replace(".", " ")}`,
    })),
  }
}
