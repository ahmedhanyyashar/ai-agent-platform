import {
  streamMessage,
  type ChatDeps,
} from "@/modules/chat"

// Sends a chat message and reads the streamed answer to its end: the text
// of the answer, or why there is none.
export async function ask(
  deps: ChatDeps,
  accountId: string,
  agentId: string,
  text: string
) {
  const result = await streamMessage(
    deps,
    accountId,
    agentId,
    text
  )
  if (!result.ok) return result
  let reply = ""
  let error: string | undefined
  for await (const chunk of result.stream) {
    if (chunk.type === "text-delta") reply += chunk.delta
    if (chunk.type === "error") error = chunk.errorText
  }
  return error
    ? ({ ok: false, reason: "failed", error } as const)
    : ({ ok: true, reply } as const)
}
