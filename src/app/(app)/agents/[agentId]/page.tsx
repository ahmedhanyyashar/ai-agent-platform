import { cookies } from "next/headers"
import { notFound } from "next/navigation"

import { EditAgent } from "@/components/edit-agent"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
    <main className="flex flex-col gap-6">
      <h1>{c.name}</h1>
      <p>
        <Badge variant="secondary">
          {agent.status === "paused" ? "Paused" : "Active"}
        </Badge>{" "}
        Version {agent.version}
      </p>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Configuration</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Versions</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex flex-col gap-1">
            {versions.map((v) => (
              <li key={v.id}>
                Version {v.version}: {v.name},{" "}
                <time dateTime={v.createdAt.toISOString()}>
                  {v.createdAt.toISOString()}
                </time>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </main>
  )
}
