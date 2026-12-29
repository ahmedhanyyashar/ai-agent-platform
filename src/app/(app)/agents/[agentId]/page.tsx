import { cookies } from "next/headers"
import Link from "next/link"
import { notFound } from "next/navigation"

import { AgentControls } from "@/components/agent-controls"
import { AgentMark } from "@/components/agent-mark"
import { ChatThread } from "@/components/chat-thread"
import { EditAgent } from "@/components/edit-agent"
import { RunStarter } from "@/components/run-starter"
import { StatusBadge } from "@/components/status-badge"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { parseStoredSchedule } from "@/lib/contracts"
import { describeSchedule, dueTimes } from "@/lib/schedule"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { getAgent, versionsOf } from "@/modules/agents"
import { listRunEntries } from "@/modules/runs"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function AgentPage({
  params,
  searchParams,
}: PageProps<"/agents/[agentId]">) {
  const { agentId } = await params
  const { tab } = await searchParams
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
  const { entries: recent } = await listRunEntries(
    context.db,
    context.accountId,
    { agentId, limit: 5 }
  )
  const shownZone = await accountTimezone(
    context.db,
    context.accountId
  )
  const c = agent.configuration
  const schedule = parseStoredSchedule(c.schedule)
  const timeZone =
    ("timezone" in schedule && schedule.timezone) || "UTC"
  const nextDue = dueTimes(
    schedule,
    timeZone,
    new Date(),
    1
  )[0]
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <AgentMark size="lg" />
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1>{c.name}</h1>
                <Badge
                  variant={
                    agent.status === "paused"
                      ? "neutral"
                      : "success"
                  }
                >
                  {agent.status === "paused"
                    ? "Paused"
                    : "Active"}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                Version {agent.version}
                {c.description ? ` · ${c.description}` : ""}
              </p>
            </div>
          </div>
          <div
            className="flex flex-wrap items-start gap-2"
            data-tour="run-now"
          >
            <RunStarter agentId={agentId} />
          </div>
        </div>
        {agent.needsConnection.length > 0 ? (
          <Alert variant="warning">
            <AlertDescription>
              Needs connection: reconnect{" "}
              {agent.needsConnection.join(", ")} on the{" "}
              <Link href="/apps">Apps</Link> page. Due runs
              are skipped until then.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
      <Tabs
        defaultValue={
          tab === "chat" || tab === "setup"
            ? tab
            : "overview"
        }
      >
        <TabsList variant="line">
          <TabsTrigger value="overview">
            Overview
          </TabsTrigger>
          <TabsTrigger value="setup">Setup</TabsTrigger>
          <TabsTrigger value="chat">Chat</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="pt-4">
          <div className="grid gap-6 lg:grid-cols-3">
            <section className="flex flex-col gap-2 lg:col-span-2">
              <h2 className="text-xs text-muted-foreground">
                Recent runs
              </h2>
              {recent.length === 0 ? (
                <p className="text-muted-foreground">
                  No runs yet.
                </p>
              ) : (
                <ItemGroup className="gap-0 rounded-xl border">
                  {recent.map((r) => (
                    <Item
                      key={r.id}
                      asChild
                      className="rounded-none border-0 border-b last:border-b-0"
                    >
                      <Link href={`/runs/${r.id}`}>
                        <StatusBadge status={r.status} />
                        <ItemContent>
                          <ItemDescription>
                            Queued{" "}
                            {formatTime(
                              r.queuedAt,
                              shownZone
                            )}
                          </ItemDescription>
                        </ItemContent>
                      </Link>
                    </Item>
                  ))}
                </ItemGroup>
              )}
              <Link href="/runs">All runs</Link>
            </section>
            <section className="flex flex-col gap-2">
              <h2 className="text-xs text-muted-foreground">
                Schedule
              </h2>
              <Item variant="outline">
                <ItemContent>
                  <ItemTitle>
                    {describeSchedule(schedule)}
                  </ItemTitle>
                  <ItemDescription>
                    {nextDue
                      ? `Next due: ${formatTime(nextDue, shownZone)}`
                      : "No run is due."}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </section>
          </div>
        </TabsContent>
        <TabsContent
          value="setup"
          className="flex max-w-2xl flex-col gap-6 pt-4"
        >
          <EditAgent
            agentId={agentId}
            initial={{
              name: c.name,
              description: c.description,
              objective: c.objective,
              instructions: c.instructions,
              outputFormat: c.outputFormat,
              schedule: parseStoredSchedule(c.schedule),
              skills: c.skills,
            }}
          />
          <section className="flex flex-col gap-2">
            <h2 className="text-xs text-muted-foreground">
              Versions
            </h2>
            <ol className="flex flex-col gap-1">
              {versions.map((v) => (
                <li key={v.id}>
                  Version {v.version}: {v.name},{" "}
                  <time
                    dateTime={v.createdAt.toISOString()}
                  >
                    {formatTime(v.createdAt, shownZone)}
                  </time>
                </li>
              ))}
            </ol>
          </section>
          <AgentControls
            agentId={agentId}
            paused={agent.status === "paused"}
          />
        </TabsContent>
        <TabsContent
          value="chat"
          className="max-w-2xl pt-4"
        >
          <ChatThread agentId={agentId} />
        </TabsContent>
      </Tabs>
    </main>
  )
}
