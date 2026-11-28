import { cookies } from "next/headers"

import { RunView } from "@/components/run-view"
import { markViewed } from "@/modules/dashboard"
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
  return (
    <main className="flex flex-col gap-6">
      <h1>Run</h1>
      <RunView runId={runId} />
    </main>
  )
}
