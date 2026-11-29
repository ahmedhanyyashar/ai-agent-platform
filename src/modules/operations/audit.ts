import {
  listAudit,
  withSystem,
  type Database,
} from "@/lib/data-access"

// FR-75: the audit records of an account, newest first.
export function auditTrail(
  db: Database,
  accountId: string
) {
  return withSystem(db, "operator", (scope) =>
    listAudit(scope, accountId)
  )
}
