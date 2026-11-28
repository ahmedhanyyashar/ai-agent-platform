import { cookies } from "next/headers"
import Link from "next/link"

import { listAgents } from "@/modules/agents"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function AgentsPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const agents = await listAgents(
    context.db,
    context.accountId
  )
  return (
    <main>
      <h1>Agents</h1>
      <Link href="/agents/new">Create agent</Link>
      {agents.length === 0 ? (
        <p>No agents yet. Create one from a description.</p>
      ) : (
        <ul>
          {agents.map((agent) => (
            <li key={agent.id}>
              <Link href={`/agents/${agent.id}`}>
                {agent.name}
              </Link>{" "}
              {agent.status}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
