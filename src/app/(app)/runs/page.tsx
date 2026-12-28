import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { RunFilter } from "@/components/run-filter"
import { StatusBadge } from "@/components/status-badge"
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
  ItemTitle,
} from "@/components/ui/item"
import { runStatus } from "@/lib/contracts"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { listRunEntries } from "@/modules/runs"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

const capital = (s: string) =>
  s.charAt(0).toUpperCase() + s.slice(1)

// Runs of one agent or all, filtered by status; consecutive skips
// with one reason are one entry.
export default async function RunsPage({
  searchParams,
}: PageProps<"/runs">) {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const timeZone = await accountTimezone(
    context.db,
    context.accountId
  )
  const when = (iso: string | null) =>
    iso ? formatTime(iso, timeZone) : "-"
  const query = await searchParams
  const one = (k: string) =>
    typeof query[k] === "string" ? query[k] : undefined
  const status = runStatus.safeParse(one("status"))
  const agentId =
    one("agent")?.match(/^[0-9a-f-]{36}$/i)?.[0]
  const before = one("before")
  const { entries, next } = await listRunEntries(
    context.db,
    context.accountId,
    {
      agentId,
      status: status.success ? status.data : undefined,
      before: before ? new Date(before) : undefined,
    }
  )
  const link = (
    extra: Record<string, string | undefined>
  ) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries({
      agent: agentId,
      ...extra,
    }))
      if (v) params.set(k, v)
    return `/runs?${params}`
  }
  return (
    <main className="flex flex-col gap-6">
      <h1>Runs</h1>
      <div className="overflow-x-auto">
        <RunFilter
          value={status.success ? status.data : "all"}
          options={[
            { value: "all", label: "All", href: link({}) },
            ...runStatus.options.map((s) => ({
              value: s,
              label: capital(s),
              href: link({ status: s }),
            })),
          ]}
        />
      </div>
      {entries.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {status.success
                ? `No ${status.data} runs`
                : "No runs yet"}
            </EmptyTitle>
            <EmptyDescription>
              {status.success
                ? "No run has this status."
                : "A run is one go of an agent, with its steps and result."}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild variant="outline">
              {status.success ? (
                <Link href="/runs">Show all runs</Link>
              ) : (
                <Link href="/agents">Run an agent</Link>
              )}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ItemGroup className="gap-0 rounded-xl border">
          {entries.map((e) => {
            const row = (
              <>
                <StatusBadge status={e.status} />
                <ItemContent>
                  <ItemTitle>{e.agentName}</ItemTitle>
                  <ItemDescription>
                    {e.count > 1
                      ? `${e.count} skipped runs (${e.skipReason}), due ${when(e.firstDueAt)} to ${when(e.lastDueAt)}`
                      : `${e.startCause === "scheduled" ? "Scheduled" : "Manual"}${e.skipReason ? `, skipped: ${e.skipReason}` : ""}. Queued ${when(e.queuedAt)}; started ${when(e.startedAt)}; ended ${when(e.endedAt)}`}
                    {" · "}Configuration version{" "}
                    {e.agentVersion}
                  </ItemDescription>
                </ItemContent>
                {e.status === "skipped" ? null : (
                  <span className="text-link">
                    Open run
                  </span>
                )}
              </>
            )
            return (
              <Item
                key={e.id}
                className="min-h-14 rounded-none border-0 border-b last:border-b-0"
                asChild={e.status !== "skipped"}
              >
                {e.status === "skipped" ? (
                  <div>{row}</div>
                ) : (
                  <Link href={`/runs/${e.id}` as Route}>
                    {row}
                  </Link>
                )}
              </Item>
            )
          })}
        </ItemGroup>
      )}
      {next ? (
        <div>
          <Button asChild variant="outline">
            <Link
              href={
                link({
                  status: status.data,
                  before: next,
                }) as Route
              }
            >
              Older runs
            </Link>
          </Button>
        </div>
      ) : null}
    </main>
  )
}
