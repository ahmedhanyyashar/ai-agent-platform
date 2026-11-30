import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { SignOut } from "@/components/sign-out"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { summaryFor } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// SRF-2: what needs attention, counts, the briefing, the latest results and
// the upcoming runs, in that order (PAT-8). Every item links to its agent or
// run (FR-67).
export default async function DashboardPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const summary = await summaryFor(
    context.db,
    context.accountId
  )
  const timeZone = await accountTimezone(
    context.db,
    context.accountId
  )
  const when = (iso: string) => formatTime(iso, timeZone)
  if (!summary.hasAgents) {
    return (
      <main className="flex flex-col gap-6">
        <h1>Dashboard</h1>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>No agents yet</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p>Describe a chore and an agent does it.</p>
            <Button asChild>
              <Link href="/agents/new">Create agent</Link>
            </Button>
          </CardContent>
        </Card>
        <div>
          <SignOut />
        </div>
      </main>
    )
  }
  const { counts } = summary
  return (
    <main className="flex flex-col gap-6">
      <h1>Dashboard</h1>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Needs attention</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {summary.attention.length === 0 ? (
            <p>Nothing needs attention.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {summary.attention.map((item) => (
                <li
                  key={`${item.kind}-${item.agentId}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  {item.kind === "failed" ? (
                    <>
                      <Badge variant="destructive">
                        Failed
                      </Badge>
                      <Link
                        href={
                          `/runs/${item.runId}` as Route
                        }
                      >
                        {item.agentName}
                      </Link>
                      <span>{item.message}</span>
                    </>
                  ) : (
                    <>
                      <Badge variant="destructive">
                        Needs connection
                      </Badge>
                      <Link
                        href={
                          `/agents/${item.agentId}` as Route
                        }
                      >
                        {item.agentName}
                      </Link>
                      <Link href="/apps">
                        Connect {item.apps.join(", ")}
                      </Link>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Last {counts.windowDays} days</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          <p>
            Completed {counts.completed} | Failed{" "}
            {counts.failed} | Running {counts.running} |
            Skipped {counts.skipped}
          </p>
          <p>
            Agents with a schedule: {counts.scheduledAgents}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Briefing</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-1">
            {summary.briefing.map((line) => (
              <li key={line.text}>{line.text}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Latest results</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.latestResults.length === 0 ? (
              <p>No results yet.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {summary.latestResults.map((r) => (
                  <li key={r.runId}>
                    <Link
                      href={`/runs/${r.runId}` as Route}
                    >
                      {r.agentName}
                    </Link>
                    , {when(r.at)}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Upcoming runs</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.upcoming.length === 0 ? (
              <p>No runs are scheduled.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {summary.upcoming.map((u) => (
                  <li key={u.agentId}>
                    <Link
                      href={`/agents/${u.agentId}` as Route}
                    >
                      {u.agentName}
                    </Link>
                    , {when(u.dueAt)}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <div>
        <SignOut />
      </div>
    </main>
  )
}
