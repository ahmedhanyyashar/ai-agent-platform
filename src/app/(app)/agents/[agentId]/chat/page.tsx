import { redirect } from "next/navigation"

// The chat is the Chat tab of the agent page.
export default async function ChatPage({
  params,
}: PageProps<"/agents/[agentId]/chat">) {
  const { agentId } = await params
  redirect(`/agents/${agentId}?tab=chat`)
}
