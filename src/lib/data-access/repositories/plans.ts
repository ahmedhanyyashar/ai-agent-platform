import { eq } from "drizzle-orm"

import type { Database } from "../client"
import type { AccountScope } from "../context"
import { accounts, plans } from "../tables"

// FR-68, FR-71: the quota values of the account's plan, read at each action
// so a change applies from the next one.
export async function getQuotas(scope: AccountScope) {
  const [row] = await scope.tx
    .select({
      plan: plans.name,
      agentsQuota: plans.agentsQuota,
      runsQuotaPerMonth: plans.runsQuotaPerMonth,
    })
    .from(accounts)
    .innerJoin(plans, eq(plans.name, accounts.plan))
    .where(eq(accounts.id, scope.accountId))
  return row
}

// FR-71: the operator's change of a plan's quota values.
export async function setPlanQuotas(
  db: Database,
  plan: string,
  quotas: { agentsQuota: number; runsQuotaPerMonth: number }
) {
  await db
    .update(plans)
    .set(quotas)
    .where(eq(plans.name, plan))
}
