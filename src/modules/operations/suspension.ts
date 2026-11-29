import {
  applySuspension,
  liftSuspension,
  recordAudit,
  withSystem,
  type Database,
} from "@/lib/data-access"

export type SuspensionResult =
  | { ok: true }
  | { ok: false; reason: "reason_required" | "no_change" }

// FR-74, BR-25: suspends an account on an operator's word. Its sessions end,
// queued runs are cancelled, sign-in is refused, and the operator, time and
// reason are recorded in the same transaction. A reason is required;
// `no_change` when the account is unknown or already suspended.
export async function suspendAccount(
  db: Database,
  operator: string,
  accountId: string,
  reason: string
): Promise<SuspensionResult> {
  return change(db, operator, accountId, reason, "suspend")
}

// FR-74: lifts the suspension; the user signs in again as before.
export async function reinstateAccount(
  db: Database,
  operator: string,
  accountId: string,
  reason: string
): Promise<SuspensionResult> {
  return change(
    db,
    operator,
    accountId,
    reason,
    "reinstate"
  )
}

async function change(
  db: Database,
  operator: string,
  accountId: string,
  reason: string,
  action: "suspend" | "reinstate"
): Promise<SuspensionResult> {
  if (reason.trim() === "") {
    return { ok: false, reason: "reason_required" }
  }
  return withSystem(db, "operator", async (scope) => {
    const changed =
      action === "suspend"
        ? await applySuspension(
            scope,
            accountId,
            new Date()
          )
        : await liftSuspension(scope, accountId)
    if (!changed) return { ok: false, reason: "no_change" }
    await recordAudit(scope, {
      accountId,
      operator,
      action,
      reason: reason.trim(),
    })
    return { ok: true }
  })
}
