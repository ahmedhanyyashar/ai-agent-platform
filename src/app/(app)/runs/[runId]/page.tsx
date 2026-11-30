import { cookies } from "next/headers"

import { RunView } from "@/components/run-view"
import { formatTime } from "@/lib/time"
import { accountTimezone } from "@/modules/account"
import { markViewed } from "@/modules/dashboard"
import { runHeader } from "@/modules/runs"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

export default async function RunPage({
  params,
}: PageProps<"/runs/[runId]">) {
  const { runId } = await params
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  // FR-66: viewing the run clears its notification
  if (context && /^[0-9a-f-]{36}$/i.test(runId)) {
    await markViewed(context.db, context.accountId, {
      runId,
    })
  }
  const header =
    context && /^[0-9a-f-]{36}$/i.test(runId)
      ? await runHeader(
          context.db,
          context.accountId,
          runId
        )
      : null
  const timeZone = context
    ? await accountTimezone(context.db, context.accountId)
    : "UTC"
  return (
    <main className="flex flex-col gap-6">
      <h1>{header ? header.agentName : "Run"}</h1>
      {header ? (
        <p className="text-muted-foreground">
          Run of {formatTime(header.queuedAt, timeZone)}.
          Started by{" "}
          {header.startCause === "scheduled"
            ? "its schedule"
            : "you"}
          .
        </p>
      ) : null}
      <RunView runId={runId} timeZone={timeZone} />
    </main>
  )
}
