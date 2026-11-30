import {
  countAgents,
  countQueuedRunsSince,
  getQuotas,
  type AccountScope,
} from "@/lib/data-access"

// The name a person reads for a stored plan name: Free for the default plan,
// Demo for the plan of the demo accounts.
export const planLabel = (name: string) =>
  name === "default"
    ? "Free"
    : name === "demo"
      ? "Demo"
      : name

// BR-13: the calendar month (UTC) a run counts in.
export function monthStart(now: Date) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  )
}

export function nextMonthStart(now: Date) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  )
}

const resetDate = (now: Date) =>
  nextMonthStart(now).toISOString().slice(0, 10)

// FR-69: a refusal names the quota and, for runs, when it resets.
export const agentsQuotaMessage = (quota: number) =>
  `The agents quota is ${quota}. Delete an agent to create another.`
export const runsQuotaMessage = (
  quota: number,
  now: Date
) =>
  `The runs quota of ${quota} for this month is used. It resets on ${resetDate(now)} (UTC).`

// FR-68, FR-70: the plan with usage against each quota. Runs used are the
// runs queued since the month began, so the count starts again by itself
// when the month changes.
export async function planFor(
  scope: AccountScope,
  now = new Date()
) {
  const quotas = await getQuotas(scope)
  return {
    plan: quotas.plan,
    agents: {
      used: await countAgents(scope),
      quota: quotas.agentsQuota,
    },
    runs: {
      used: await countQueuedRunsSince(
        scope,
        monthStart(now)
      ),
      quota: quotas.runsQuotaPerMonth,
      resetsAt: nextMonthStart(now).toISOString(),
    },
  }
}
