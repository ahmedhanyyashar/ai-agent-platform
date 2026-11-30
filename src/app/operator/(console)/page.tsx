import type { Route } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { OperatorForm } from "@/components/operator-form"
import { OperatorSignOut } from "@/components/operator-sign-out"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2>Service, last {days} days</h2>
        <div className="flex flex-col gap-2">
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
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2>Account lookup</h2>
        <div className="flex flex-col gap-4">
          <form
            method="get"
            className="flex flex-wrap items-end gap-2"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="q">
                Account id or address
              </Label>
              <Input id="q" name="q" defaultValue={q} />
            </div>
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
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2>Apps</h2>
        <div className="flex flex-col gap-4">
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
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2>Support</h2>
        <div className="flex flex-col gap-2">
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
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border p-4">
        <h2>Audit trail</h2>
        <div className="">
          {audit.length === 0 ? (
            <p>No operator action yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Operator</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audit.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      {r.at.toISOString()}
                    </TableCell>
                    <TableCell>{r.operator}</TableCell>
                    <TableCell>{r.action}</TableCell>
                    <TableCell>
                      {r.accountId ?? r.target}
                    </TableCell>
                    <TableCell>{r.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </section>
    </main>
  )
}
