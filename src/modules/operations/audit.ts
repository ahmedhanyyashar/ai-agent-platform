import {
  recentAudit,
  withSystem,
  type Database,
} from "@/lib/data-access"

// FR-75: the newest audit records, of one account when given.
export function auditTrail(
  db: Database,
  options: { accountId?: string; limit?: number } = {}
) {
  return withSystem(db, "operator", (scope) =>
    recentAudit(scope, {
      accountId: options.accountId,
      limit: options.limit ?? 50,
    })
  )
}
