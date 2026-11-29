import {
  and,
  desc,
  eq,
  isNotNull,
  isNull,
} from "drizzle-orm"

import type { SystemScope } from "../context"
import {
  accounts,
  auditRecords,
  runs,
  sessions,
} from "../tables"

// FR-74: marks the account suspended, ends its sessions and cancels its
// queued runs; a run in progress finishes (FR-85). False when the account
// is unknown or already suspended.
export async function applySuspension(
  scope: SystemScope,
  accountId: string,
  now: Date
) {
  const [row] = await scope.tx
    .update(accounts)
    .set({ suspendedAt: now })
    .where(
      and(
        eq(accounts.id, accountId),
        isNull(accounts.suspendedAt)
      )
    )
    .returning({ id: accounts.id })
  if (!row) return false
  await scope.tx
    .update(sessions)
    .set({ revokedAt: now })
    .where(
      and(
        eq(sessions.accountId, accountId),
        isNull(sessions.revokedAt)
      )
    )
  await scope.tx
    .update(runs)
    .set({ status: "cancelled", endedAt: now })
    .where(
      and(
        eq(runs.accountId, accountId),
        eq(runs.status, "queued")
      )
    )
  return true
}

// False when the account is unknown or not suspended.
export async function liftSuspension(
  scope: SystemScope,
  accountId: string
) {
  const [row] = await scope.tx
    .update(accounts)
    .set({ suspendedAt: null })
    .where(
      and(
        eq(accounts.id, accountId),
        isNotNull(accounts.suspendedAt)
      )
    )
    .returning({ id: accounts.id })
  return Boolean(row)
}

export async function recordAudit(
  scope: SystemScope,
  record: {
    accountId: string
    operator: string
    action: string
    reason: string
  }
) {
  await scope.tx.insert(auditRecords).values(record)
}

// FR-75: the records of one account, newest first.
export async function listAudit(
  scope: SystemScope,
  accountId: string
) {
  return scope.tx
    .select()
    .from(auditRecords)
    .where(eq(auditRecords.accountId, accountId))
    .orderBy(desc(auditRecords.at))
}
