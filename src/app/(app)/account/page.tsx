import { cookies } from "next/headers"

import { DeleteAccount } from "@/components/delete-account"
import { TimezoneForm } from "@/components/timezone-form"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  getAccountTimezone,
  withAccount,
} from "@/lib/data-access"
import { planFor, planLabel } from "@/modules/account"
import { sessionContext } from "@/server/context"
import { sessionCookie } from "@/server/session"

// SRF-11: the plan, usage against each quota and when runs reset (FR-68),
// the timezone, and deleting the account (UX-15).
export default async function AccountPage() {
  const context = await sessionContext(
    (await cookies()).get(sessionCookie)?.value
  )
  if (!context) return null
  const { plan, timezone } = await withAccount(
    context.db,
    context.accountId,
    async (scope) => ({
      plan: await planFor(scope),
      timezone: await getAccountTimezone(scope),
    })
  )
  const meters = [
    {
      label: "Agents",
      used: plan.agents.used,
      quota: plan.agents.quota,
      note: null,
    },
    {
      label: "Runs this month",
      used: plan.runs.used,
      quota: plan.runs.quota,
      note: `Resets ${plan.runs.resetsAt.slice(0, 10)} (UTC)`,
    },
  ]
  return (
    <main className="flex flex-col gap-6">
      <h1>Plan and account</h1>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Plan: {planLabel(plan.plan)}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {meters.map((m) => (
            <div
              key={m.label}
              className="flex flex-col gap-1"
            >
              <label htmlFor={m.label}>
                {m.label}: {m.used} of {m.quota}
              </label>
              <meter
                id={m.label}
                min={0}
                max={m.quota}
                value={m.used}
              />
              {m.note ? <p>{m.note}</p> : null}
            </div>
          ))}
        </CardContent>
      </Card>
      <TimezoneForm timezone={timezone} />
      <section className="flex flex-col gap-2">
        <h2>Delete account</h2>
        <DeleteAccount />
      </section>
    </main>
  )
}
