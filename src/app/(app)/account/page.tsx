import { cookies } from "next/headers"

import { DeleteAccount } from "@/components/delete-account"
import { TimezoneForm } from "@/components/timezone-form"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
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
    <main className="flex max-w-2xl flex-col gap-6">
      <h1>Plan and account</h1>
      <section className="flex flex-col gap-2">
        <h2 className="text-xs text-muted-foreground">
          Plan: {planLabel(plan.plan)}
        </h2>
        <ItemGroup className="gap-2">
          {meters.map((m) => {
            const ratio = m.used / m.quota
            return (
              <Item key={m.label} variant="outline">
                <ItemContent>
                  <ItemTitle>
                    {m.label}: {m.used} of {m.quota}
                  </ItemTitle>
                  <Progress
                    value={Math.min(100, ratio * 100)}
                    aria-label={m.label}
                    variant={
                      ratio >= 1
                        ? "at-limit"
                        : ratio >= 0.8
                          ? "near-limit"
                          : "default"
                    }
                  />
                  {m.note ? (
                    <ItemDescription>
                      {m.note}
                    </ItemDescription>
                  ) : null}
                </ItemContent>
              </Item>
            )
          })}
        </ItemGroup>
      </section>
      <TimezoneForm timezone={timezone} />
      <section className="flex flex-col gap-2">
        <h2 className="text-xs text-muted-foreground">
          Delete account
        </h2>
        <DeleteAccount />
      </section>
    </main>
  )
}
