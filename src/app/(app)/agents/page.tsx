import { cookies } from "next/headers"
import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
    <main className="flex flex-col gap-6">
      <h1>Agents</h1>
      {agents.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>No agents yet</h2>
            </CardTitle>
            <CardAction>
              <Button asChild>
                <Link href="/agents/new">Create agent</Link>
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {agents.map((agent) => (
            <li key={agent.id}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h2>{agent.name}</h2>
                  </CardTitle>
                  <CardAction className="flex items-center gap-2">
                    {agent.needsConnection.length > 0 ? (
                      <Badge variant="destructive">
                        Needs connection
                      </Badge>
                    ) : null}
                    <Badge variant="secondary">
                      {agent.status === "paused"
                        ? "Paused"
                        : "Active"}
                    </Badge>
                    <Button asChild variant="outline">
                      <Link href={`/agents/${agent.id}`}>
                        Open {agent.name}
                      </Link>
                    </Button>
                  </CardAction>
                </CardHeader>
                <CardContent className="flex flex-col gap-1">
                  <p className="text-muted-foreground">
                    {agent.schedule}
                  </p>
                  <p>
                    Last run:{" "}
                    {agent.lastRunStatus ? (
                      <StatusBadge
                        status={agent.lastRunStatus}
                      />
                    ) : (
                      "none yet"
                    )}
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
