import {
  ensureThread,
  listMessages,
  withAccount,
  type Database,
} from "@/lib/data-access"

export type ChatMessage = {
  id: string
  role: "user" | "agent"
  content: string
  createdAt: string
}

// FR-57: the thread of an agent with its messages, created when none exists.
// Null when the agent is not the account's.
export function openThread(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, async (scope) => {
    const thread = await ensureThread(scope, agentId)
    if (!thread) return null
    return {
      id: thread.id,
      messages: (await listMessages(scope, thread.id)).map(
        (m): ChatMessage => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt.toISOString(),
        })
      ),
    }
  })
}
