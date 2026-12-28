import {
  CircleAlert,
  CircleCheck,
  Plug,
} from "lucide-react"
import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { AgentMark } from "@/components/agent-mark"
import { SectionView } from "@/components/result-sections"
import { SectionError } from "@/components/section-error"
import { StatusBadge } from "@/components/status-badge"
import { TourInvite } from "@/components/tour/tour-invite"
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
import { catalog } from "@/modules/adapters"
import {
  appDisplayNames,
  summaryFor,
} from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// The greeting follows the hour in the person's own time zone.
function greeting(timeZone: string, now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    }).format(now)
  )
  if (hour < 5 || hour >= 18) return "Good evening"
  return hour < 12 ? "Good morning" : "Good afternoon"
}

// The briefing, what needs the person, the latest results with what
// they say, and the upcoming runs. Every item links to its agent or
// run.
export default async function DashboardPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const entries = catalog()
  const summary = await summaryFor(
    context.db,
    context.accountId
  ).catch(() => null)
  const timeZone = await accountTimezone(
    context.db,
    context.accountId
  )
  const when = (iso: string) => formatTime(iso, timeZone)
  const title = <h1>{greeting(timeZone)}</h1>
  // the summary could not load: each section shows its own banner
  if (!summary) {
    return (
      <main className="flex flex-col gap-8">
        {title}
        <SectionError name="Needs attention" />
        <SectionError name="Latest results" />
        <SectionError name="Coming up" />
      </main>
    )
  }
  if (!summary.hasAgents) {
    return (
      <main className="flex flex-col gap-6">
        {title}
        <TourInvite />
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No agents yet</EmptyTitle>
            <EmptyDescription>
              Describe a chore and an agent does it, or
              start from a template.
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
    <main className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        {title}
        <p className="text-muted-foreground">
          {summary.briefing
            .map((line) => line.text)
            .join(" ")}
        </p>
      </div>
      <TourInvite />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-8 lg:col-span-2">
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2">
              Needs attention
              {summary.attention.length > 0 ? (
                <span className="text-muted-foreground">
                  {summary.attention.length}
                </span>
              ) : null}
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
                      className="border-danger"
                    >
                      <ItemMedia variant="icon">
                        <CircleAlert className="text-danger" />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle>
                          {item.agentName} failed
                        </ItemTitle>
                        <ItemDescription>
                          {item.message}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button asChild size="sm">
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
                      className="border-warning"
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
                          </Link>{" "}
                          needs{" "}
                          {appDisplayNames(
                            item.apps,
                            entries
                          ).join(", ")}
                        </ItemTitle>
                        <ItemDescription>
                          It will not run until{" "}
                          {appDisplayNames(
                            item.apps,
                            entries
                          ).join(", ")}{" "}
                          {item.apps.length === 1
                            ? "is"
                            : "are"}{" "}
                          connected.
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button asChild size="sm">
                          <Link href="/apps">
                            Connect{" "}
                            {appDisplayNames(
                              item.apps,
                              entries
                            ).join(", ")}
                          </Link>
                        </Button>
                      </ItemActions>
                    </Item>
                  )
                )}
              </ItemGroup>
            )}
          </section>
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2>Latest results</h2>
              <Link
                href="/runs"
                className="text-sm text-link"
              >
                All runs
              </Link>
            </div>
            {summary.latestResults.length === 0 ? (
              <Empty className="border" data-tour="results">
                <EmptyHeader>
                  <EmptyTitle>No results yet</EmptyTitle>
                  <EmptyDescription>
                    Open an agent and choose Run now to see
                    its result here.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button asChild variant="outline">
                    <Link href="/agents">
                      See your agents
                    </Link>
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <div className="flex flex-col gap-3">
                {summary.latestResults.map((r, index) => (
                  <article
                    key={r.runId}
                    data-tour={
                      index === 0 ? "results" : undefined
                    }
                    className="flex flex-col gap-4 rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-3">
                      <AgentMark size="sm" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link
                          href={
                            `/agents/${r.agentId}` as Route
                          }
                          className="font-medium"
                        >
                          {r.agentName}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {when(r.at)}
                        </span>
                      </div>
                      <StatusBadge status="completed" />
                    </div>
                    {r.sections
                      .slice(0, 2)
                      .map((section) => (
                        <SectionView
                          key={section.name}
                          section={section}
                        />
                      ))}
                    <div className="flex justify-end border-t pt-3">
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                      >
                        <Link
                          href={`/runs/${r.runId}` as Route}
                        >
                          Open run
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
        <section className="flex flex-col gap-3">
          <h2>Coming up</h2>
          {summary.upcoming.length === 0 ? (
            <p className="text-muted-foreground">
              No runs are scheduled.
            </p>
          ) : (
            <ol className="flex flex-col gap-4 border-l pl-4">
              {summary.upcoming.map((u) => (
                <li
                  key={u.agentId}
                  className="flex flex-col"
                >
                  <span className="text-sm font-medium">
                    {when(u.dueAt)}
                  </span>
                  <Link
                    href={`/agents/${u.agentId}` as Route}
                    className="text-muted-foreground"
                  >
                    {u.agentName}
                  </Link>
                  {u.blocked ? (
                    <span className="text-xs text-warning">
                      Will not run until its apps are
                      connected
                    </span>
                  ) : null}
                </li>
              ))}
            </ol>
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
