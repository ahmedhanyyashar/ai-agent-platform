import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { OperatorForm } from "@/components/operator-form"
import { OperatorSignOut } from "@/components/operator-sign-out"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { parameters } from "@/lib/config"
import {
  latestSupportCount,
  withSystem,
} from "@/lib/data-access"
import { planLabel } from "@/modules/account"
import {
  auditTrail,
  disabledApps,
  lookupAccount,
  serviceView,
} from "@/modules/operations"
import { operatorContext } from "@/server/context"
import { operatorCookie } from "@/server/session"

const periods = [1, 7, 30]

// SRF-13: service view, account lookup with suspension, app disabling, the
// support count and the audit trail. Metadata only (BR-28).
export default async function OperatorPage({
  searchParams,
}: PageProps<"/operator">) {
  const context = await operatorContext(
    (await cookies()).get(operatorCookie)?.value
  )
  if (!context) return null
  const { db } = context
  const query = await searchParams
  const q = typeof query.q === "string" ? query.q : ""
  const days = periods.includes(Number(query.days))
    ? Number(query.days)
    : 7
  const to = new Date()
  const from = new Date(to.getTime() - days * 86_400_000)
  const [view, accounts, apps, audit, support] =
    await Promise.all([
      serviceView(db, from, to),
      lookupAccount(db, q),
      disabledApps(db),
      auditTrail(db, { limit: 50 }),
      withSystem(db, "operator", latestSupportCount),
    ])
  return (
    <main className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1>Operator console</h1>
        <OperatorSignOut />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Service, last {days} days</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <nav aria-label="Period" className="flex gap-2">
            {periods.map((p) => (
              <Button key={p} asChild variant="outline">
                <Link href={`/operator?days=${p}` as Route}>
                  {p} {p === 1 ? "day" : "days"}
                </Link>
              </Button>
            ))}
          </nav>
          <p>
            Scheduled runs started on time:{" "}
            {view.onTimeShare === null
              ? "no scheduled runs"
              : `${(view.onTimeShare * 100).toFixed(1)}% of ${view.scheduled}`}
          </p>
          <p>Queue depth: {view.queueDepth}</p>
          <h3>Failures by reason</h3>
          {view.failures.length === 0 ? (
            <p>No failed runs.</p>
          ) : (
            <ul>
              {view.failures.map((f) => (
                <li key={f.reason}>
                  {f.reason}: {f.count}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Account lookup</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form method="get" className="flex gap-2">
            <label htmlFor="q">Account id or address</label>
            <input id="q" name="q" defaultValue={q} />
            <Button type="submit">Look up</Button>
          </form>
          {q !== "" && accounts.length === 0 ? (
            <p>No account found.</p>
          ) : null}
          {accounts.map((a) => (
            <section
              key={a.id}
              aria-label={`Account ${a.id}`}
              className="flex flex-col gap-2"
            >
              <h3>{a.id}</h3>
              <p>
                {a.demo ? "Demo account" : "Account"}, plan{" "}
                {planLabel(a.plan)}, timezone {a.timezone},
                created {a.createdAt.toISOString()}
              </p>
              <p>
                Identities:{" "}
                {a.identities
                  .map(
                    (i) => `${i.provider} ${i.email ?? ""}`
                  )
                  .join(", ") || "none"}
              </p>
              <p>
                {a.suspendedAt
                  ? `Suspended since ${a.suspendedAt.toISOString()}`
                  : "Not suspended"}
                {a.deletionRequestedAt
                  ? `, deletion requested ${a.deletionRequestedAt.toISOString()}`
                  : ""}
              </p>
              <p>
                {a.agents} agents; runs:{" "}
                {Object.entries(a.runsByStatus)
                  .map(([s, n]) => `${s} ${n}`)
                  .join(", ") || "none"}
              </p>
              <ul>
                {a.recentRuns.map((r) => (
                  <li key={r.id}>
                    {r.status}
                    {r.failureReason
                      ? ` (${r.failureReason})`
                      : ""}{" "}
                    queued {r.queuedAt.toISOString()}
                  </li>
                ))}
              </ul>
              <OperatorForm
                endpoint={`/api/v1/operator/accounts/${a.id}/${a.suspendedAt ? "reinstate" : "suspend"}`}
                fields={[
                  { name: "reason", label: "Reason" },
                ]}
                submit={
                  a.suspendedAt
                    ? "Reinstate account"
                    : "Suspend account"
                }
              />
            </section>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Apps</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {apps.length === 0 ? (
            <p>No app is disabled.</p>
          ) : (
            apps.map((a) => (
              <div key={a.app}>
                <p>
                  {a.app} is disabled: {a.reason}
                </p>
                <OperatorForm
                  endpoint="/api/v1/operator/apps"
                  fields={[
                    { name: "reason", label: "Reason" },
                  ]}
                  fixed={{ app: a.app, enabled: true }}
                  submit={`Enable ${a.app}`}
                />
              </div>
            ))
          )}
          <OperatorForm
            endpoint="/api/v1/operator/apps"
            fields={[
              { name: "app", label: "App" },
              { name: "reason", label: "Reason" },
            ]}
            submit="Disable app"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Support</h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <p>
            Open support items:{" "}
            {support
              ? `${support.openItems} (recorded ${support.recordedAt.toISOString()} by ${support.operator})`
              : "not recorded"}
            . Sign-ups pause above{" "}
            {parameters.supportPauseOpenItems}.
          </p>
          <OperatorForm
            endpoint="/api/v1/operator/support"
            fields={[
              { name: "openItems", label: "Open items" },
            ]}
            submit="Record count"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Audit trail</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {audit.length === 0 ? (
            <p>No operator action yet.</p>
          ) : (
            <ul>
              {audit.map((r) => (
                <li key={r.id}>
                  {r.at.toISOString()} {r.operator}{" "}
                  {r.action} {r.accountId ?? r.target}:{" "}
                  {r.reason}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
