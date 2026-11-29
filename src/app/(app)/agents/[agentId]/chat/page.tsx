import { cookies } from "next/headers"

import { ChatThread } from "@/components/chat-thread"
import { getAgent } from "@/modules/agents"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function ChatPage({
  params,
}: PageProps<"/agents/[agentId]/chat">) {
  const { agentId } = await params
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  const agent =
    context && /^[0-9a-f-]{36}$/i.test(agentId)
      ? await getAgent(
          context.db,
          context.accountId,
          agentId
        )
      : null
  return (
    <main className="flex flex-col gap-6">
      <h1>
        {agent?.configuration
          ? `Chat with ${agent.configuration.name}`
          : "Chat"}
      </h1>
      <ChatThread agentId={agentId} />
    </main>
  )
}
