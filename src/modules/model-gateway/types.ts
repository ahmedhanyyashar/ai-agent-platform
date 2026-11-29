// The conversation a call carries; every entry is also a valid AI SDK
// model message.
export type Message = {
  role: "system" | "user" | "assistant"
  content: string
}

// An action the model may request, offered to it as an AI SDK tool.
export type ActionDefinition = {
  name: string
  description: string
}

// What a call returns: the text, the actions the model asked for and the
// tokens it used, read from the AI SDK result.
export type ModelReply = {
  text: string
  actionRequests: { name: string; arguments: unknown }[]
  usage: { inputTokens: number; outputTokens: number }
}
