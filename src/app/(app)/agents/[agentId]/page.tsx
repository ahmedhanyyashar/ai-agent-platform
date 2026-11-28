import { cookies } from "next/headers"
import { notFound } from "next/navigation"

import { EditAgent } from "@/components/edit-agent"
import { getAgent, versionsOf } from "@/modules/agents"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function AgentPage({
  params,
}: PageProps<"/agents/[agentId]">) {
  const { agentId } = await params
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context || !/^[0-9a-f-]{36}$/i.test(agentId))
    notFound()
  const agent = await getAgent(
    context.db,
    context.accountId,
    agentId
  )
  if (!agent?.configuration) notFound()
  const versions = await versionsOf(
    context.db,
    context.accountId,
    agentId
  )
  const c = agent.configuration
  return (
    <main>
      <h1>{c.name}</h1>
      <p>
        {agent.status}, version {agent.version}
      </p>
      <EditAgent
        agentId={agentId}
        initial={{
          name: c.name,
          description: c.description,
          objective: c.objective,
          instructions: c.instructions,
          outputFormat: c.outputFormat,
          schedule: c.schedule,
          skills: c.skills,
        }}
      />
      <h2>Versions</h2>
      <ol>
        {versions.map((v) => (
          <li key={v.id}>
            Version {v.version}: {v.name},{" "}
            {v.createdAt.toISOString()}
          </li>
        ))}
      </ol>
    </main>
  )
}
