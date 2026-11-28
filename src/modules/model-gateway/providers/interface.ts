export type Message = {
  role: "system" | "user" | "assistant"
  content: string
}

export type ActionDefinition = {
  name: string
  description: string
}

export type ProviderRequest = {
  messages: Message[]
  actions: ActionDefinition[]
}

export type ProviderReply = {
  text: string
  actionRequests: { name: string; arguments: unknown }[]
  usage: { inputTokens: number; outputTokens: number }
}

// IF-3: the one operation every reasoning service implements (AD-11). A
// provider that cannot answer in time or is down throws; the gateway turns
// that into a transient failure.
export type ReasoningProvider = {
  generate(
    request: ProviderRequest,
    signal: AbortSignal
  ): Promise<ProviderReply>
}
