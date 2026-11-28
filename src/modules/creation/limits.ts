import { parameters } from "@/lib/config"
import {
  countAgents,
  withAccount,
  type Database,
} from "@/lib/data-access"

// BR-13, FR-16: an account at its agents quota (P-7) may not start another
// agent.
export async function agentsQuotaReached(
  db: Database,
  accountId: string
) {
  return (
    (await withAccount(db, accountId, countAgents)) >=
    parameters.agentsQuota
  )
}
