import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { StatusBadge } from "@/components/status-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { runStatus } from "@/lib/contracts"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { listRunEntries } from "@/modules/runs"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// SRF-8: runs of one agent or all, filtered by status; consecutive skips
// with one reason are one entry (FR-49, FR-104).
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
    return `/runs?${params}` as Route
  }
  return (
    <main className="flex flex-col gap-6">
      <h1>Runs</h1>
      <nav
        aria-label="Filter by status"
        className="flex flex-wrap gap-2"
      >
        <Button
          asChild
          variant={status.success ? "outline" : "default"}
        >
          <Link href={link({})}>All</Link>
        </Button>
        {runStatus.options.map((s) => (
          <Button
            key={s}
            asChild
            variant={
              status.data === s ? "default" : "outline"
            }
          >
            <Link href={link({ status: s })}>{s}</Link>
          </Button>
        ))}
      </nav>
      {entries.length === 0 ? (
        <p>Runs appear here once an agent has run.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {entries.map((e) => (
            <li key={e.id}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <StatusBadge status={e.status} />{" "}
                    {e.agentName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-1">
                  {e.count > 1 ? (
                    <p>
                      {e.count} skipped runs ({e.skipReason}
                      ), due {when(e.firstDueAt)} to{" "}
                      {when(e.lastDueAt)}
                    </p>
                  ) : (
                    <>
                      <p>
                        {e.startCause === "scheduled"
                          ? "Scheduled"
                          : "Manual"}
                        {e.skipReason
                          ? `, skipped: ${e.skipReason}`
                          : ""}
                      </p>
                      <p className="text-muted-foreground">
                        Queued {when(e.queuedAt)}; started{" "}
                        {when(e.startedAt)}; ended{" "}
                        {when(e.endedAt)}
                      </p>
                    </>
                  )}
                  <p className="text-muted-foreground">
                    Configuration version {e.agentVersion}
                  </p>
                  {e.status === "skipped" ? null : (
                    <Button asChild variant="outline">
                      <Link href={`/runs/${e.id}`}>
                        Open run
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {next ? (
        <Button asChild variant="outline">
          <Link
            href={link({
              status: status.data,
              before: next,
            })}
          >
            Older runs
          </Link>
        </Button>
      ) : null}
    </main>
  )
}
