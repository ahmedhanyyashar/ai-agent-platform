import {
  countAgents,
  getQuotas,
  withAccount,
  type Database,
} from "@/lib/data-access"

// BR-13, FR-16: the agents quota when the account is at it (and may not
// start another agent), otherwise null.
export async function agentsQuotaReached(
  db: Database,
  accountId: string
) {
  return withAccount(db, accountId, async (scope) => {
    const { agentsQuota } = await getQuotas(scope)
    return (await countAgents(scope)) >= agentsQuota
      ? agentsQuota
      : null
  })
}
