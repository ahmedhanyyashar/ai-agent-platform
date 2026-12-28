import { cookies } from "next/headers"
import Link from "next/link"

import { AgentCardMenu } from "@/components/agent-card-menu"
import { AgentMark } from "@/components/agent-mark"
import { StatusBadge } from "@/components/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1>Agents</h1>
        {agents.length > 0 ? (
          <Button asChild>
            <Link href="/agents/new">Create agent</Link>
          </Button>
        ) : null}
      </div>
      {agents.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              An agent does a chore you describe, by hand or
              on a schedule.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/agents/new">Create agent</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ItemGroup className="gap-0 rounded-xl border">
          {agents.map((agent) => (
            <Item
              key={agent.id}
              className="min-h-14 rounded-none border-0 border-b last:border-b-0"
            >
              <Link
                href={`/agents/${agent.id}`}
                className="flex min-w-0 flex-1 flex-wrap items-center gap-4"
              >
                <ItemMedia>
                  <AgentMark />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>{agent.name}</ItemTitle>
                  <ItemDescription>
                    {agent.schedule}
                  </ItemDescription>
                </ItemContent>
                {agent.needsConnection.length > 0 ? (
                  <Badge variant="warning">
                    Needs connection
                  </Badge>
                ) : null}
                {agent.status === "paused" ? (
                  <Badge variant="neutral">Paused</Badge>
                ) : null}
                {agent.lastRunStatus ? (
                  <StatusBadge
                    status={agent.lastRunStatus}
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    No runs yet
                  </span>
                )}
              </Link>
              <AgentCardMenu
                agentId={agent.id}
                name={agent.name}
                paused={agent.status === "paused"}
              />
            </Item>
          ))}
        </ItemGroup>
      )}
    </main>
  )
}
