import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { withAccount } from "@/lib/data-access"
import { planFor, planLabel } from "@/modules/account"
import { unviewedCount } from "@/modules/dashboard"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// Every page of the signed-in area needs a live session.
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const token = (await cookies()).get(sessionCookie)?.value
  const context = await sessionContext(token)
  // A cookie without a live session means the session ended
  if (!context)
    redirect(
      token ? "/sign-in?reason=session_ended" : "/sign-in"
    )
  const unviewed = await unviewedCount(
    context.db,
    context.accountId
  )
  const plan = await withAccount(
    context.db,
    context.accountId,
    planFor
  )
  return (
    <AppShell
      unviewed={unviewed}
      usage={{
        used: plan.runs.used,
        quota: plan.runs.quota,
      }}
      plan={`${planLabel(plan.plan)} plan`}
    >
      {children}
    </AppShell>
  )
}
