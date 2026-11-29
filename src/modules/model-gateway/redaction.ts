import { redact } from "@/lib/telemetry"

import type { Message } from "./types"

// TH-20: known secrets and anything shaped like a credential never leave in
// a prompt. `secrets` are values the caller knows are in play.
export function redactMessages(
  messages: Message[],
  secrets: string[] = []
): Message[] {
  const known = secrets.filter((s) => s.length >= 6)
  return messages.map((message) => ({
    ...message,
    content: known.reduce(
      (text, secret) =>
        text.split(secret).join("[redacted]"),
      redact(message.content) as string
    ),
  }))
}

// The AI SDK takes the system prompt apart from the conversation.
export function conversation(messages: Message[]) {
  return {
    instructions:
      messages
        .filter((m) => m.role === "system")
        .map((m) => m.content)
        .join("\n\n") || undefined,
    messages: messages.filter((m) => m.role !== "system"),
  }
}
