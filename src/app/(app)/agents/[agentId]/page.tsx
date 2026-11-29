import { cookies } from "next/headers"
import Link from "next/link"
import { notFound } from "next/navigation"

import { AgentControls } from "@/components/agent-controls"
import { EditAgent } from "@/components/edit-agent"
import { RunStarter } from "@/components/run-starter"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { parseStoredSchedule } from "@/lib/contracts"
import { describeSchedule, dueTimes } from "@/lib/schedule"
import { getAgent, versionsOf } from "@/modules/agents"
import { listRunEntries } from "@/modules/runs"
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
  const { entries: recent } = await listRunEntries(
    context.db,
    context.accountId,
    { agentId, limit: 5 }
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
      <h1>{c.name}</h1>
      <p>
        <Badge variant="secondary">
          {agent.status === "paused" ? "Paused" : "Active"}
        </Badge>{" "}
        Version {agent.version}
      </p>
      {agent.needsConnection.length > 0 ? (
        <Alert variant="destructive">
          <AlertDescription>
            Needs connection: reconnect{" "}
            {agent.needsConnection.join(", ")} on the{" "}
            <Link href="/apps">Apps</Link> page. Due runs
            are skipped until then.
          </AlertDescription>
        </Alert>
      ) : null}
      <RunStarter agentId={agentId} />
      <Button asChild variant="outline">
        <Link href={`/agents/${agentId}/chat`}>Chat</Link>
      </Button>
      <AgentControls
        agentId={agentId}
        paused={agent.status === "paused"}
      />
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Schedule</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          <p>{describeSchedule(schedule)}</p>
          <p className="text-muted-foreground">
            {nextDue
              ? `Next due: ${nextDue.toLocaleString("en-GB", { timeZone, dateStyle: "medium", timeStyle: "short" })} (${timeZone})`
              : "No run is due."}
          </p>
          <p className="text-muted-foreground">
            Last scheduled run: none yet.
          </p>
        </CardContent>
      </Card>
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
              schedule: parseStoredSchedule(c.schedule),
              skills: c.skills,
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Recent runs</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {recent.length === 0 ? (
            <p>No runs yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/runs/${r.id}`}>
                    {r.status}, queued{" "}
                    {new Date(r.queuedAt).toLocaleString(
                      "en-GB",
                      {
                        timeZone,
                        dateStyle: "medium",
                        timeStyle: "short",
                      }
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p>
            <Link href="/runs">All runs</Link>
          </p>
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
                  {v.createdAt.toLocaleString("en-GB", {
                    timeZone,
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </main>
  )
}
