import {
  CircleAlert,
  CircleCheck,
  Plug,
} from "lucide-react"
import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { summaryFor } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// SRF-2: the briefing, what needs the person, the latest results and the
// upcoming runs (PAT-8). Every item links to its agent or run (FR-67).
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
        <h1>Home</h1>
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              Describe a chore and an agent does it.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/agents/new">Create agent</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </main>
    )
  }
  const { counts } = summary
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1>Home</h1>
        <div className="flex flex-col text-muted-foreground">
          {summary.briefing.map((line) => (
            <p key={line.text}>{line.text}</p>
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="flex flex-col gap-2">
            <h2 className="text-xs text-muted-foreground">
              Needs you
              {summary.attention.length > 0
                ? ` ${summary.attention.length}`
                : ""}
            </h2>
            {summary.attention.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CircleCheck />
                  </EmptyMedia>
                  <EmptyTitle>All clear</EmptyTitle>
                  <EmptyDescription>
                    Nothing needs attention.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {summary.attention.map((item) =>
                  item.kind === "failed" ? (
                    <Item
                      key={`failed-${item.agentId}`}
                      variant="outline"
                      className="border-l-3 border-l-danger"
                    >
                      <ItemMedia variant="icon">
                        <CircleAlert className="text-danger" />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle>
                          {item.agentName}
                          <StatusBadge status="failed" />
                        </ItemTitle>
                        <ItemDescription>
                          {item.message}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                        >
                          <Link
                            href={
                              `/runs/${item.runId}` as Route
                            }
                          >
                            Open run
                          </Link>
                        </Button>
                      </ItemActions>
                    </Item>
                  ) : (
                    <Item
                      key={`connect-${item.agentId}`}
                      variant="outline"
                      className="border-l-3 border-l-warning"
                    >
                      <ItemMedia variant="icon">
                        <Plug className="text-warning" />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle>
                          <Link
                            href={
                              `/agents/${item.agentId}` as Route
                            }
                          >
                            {item.agentName}
                          </Link>
                          Needs connection
                        </ItemTitle>
                        <ItemDescription>
                          Connect {item.apps.join(", ")} so
                          it can run.
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                        >
                          <Link href="/apps">
                            Connect {item.apps.join(", ")}
                          </Link>
                        </Button>
                      </ItemActions>
                    </Item>
                  )
                )}
              </ItemGroup>
            )}
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-xs text-muted-foreground">
              Latest results
            </h2>
            {summary.latestResults.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No results yet</EmptyTitle>
                  <EmptyDescription>
                    Results appear here after an agent runs.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ItemGroup className="gap-2">
                {summary.latestResults.map((r) => (
                  <Item
                    key={r.runId}
                    variant="outline"
                    asChild
                  >
                    <Link
                      href={`/runs/${r.runId}` as Route}
                    >
                      <ItemContent>
                        <ItemTitle>{r.agentName}</ItemTitle>
                        <ItemDescription>
                          {when(r.at)}
                        </ItemDescription>
                      </ItemContent>
                      <StatusBadge status="completed" />
                    </Link>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </section>
        </div>
        <section className="flex flex-col gap-2">
          <h2 className="text-xs text-muted-foreground">
            Coming up
          </h2>
          {summary.upcoming.length === 0 ? (
            <p className="text-muted-foreground">
              No runs are scheduled.
            </p>
          ) : (
            <ItemGroup className="gap-2">
              {summary.upcoming.map((u) => (
                <Item
                  key={u.agentId}
                  variant="outline"
                  asChild
                >
                  <Link
                    href={`/agents/${u.agentId}` as Route}
                  >
                    <ItemContent>
                      <ItemTitle>{u.agentName}</ItemTitle>
                      <ItemDescription>
                        {when(u.dueAt)}
                      </ItemDescription>
                    </ItemContent>
                  </Link>
                </Item>
              ))}
            </ItemGroup>
          )}
          <p className="text-xs text-muted-foreground">
            {counts.completed} completed, {counts.failed}{" "}
            failed, {counts.running} running,{" "}
            {counts.skipped} skipped in the last{" "}
            {counts.windowDays} days.
          </p>
        </section>
      </div>
    </main>
  )
}
