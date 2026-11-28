import { ChatThread } from "@/components/chat-thread"

export default async function ChatPage({
  params,
}: PageProps<"/agents/[agentId]/chat">) {
  const { agentId } = await params
  return (
    <main className="flex flex-col gap-6">
      <h1>Chat</h1>
      <ChatThread agentId={agentId} />
    </main>
  )
}
