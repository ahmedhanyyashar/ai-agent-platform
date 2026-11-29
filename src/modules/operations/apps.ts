import {
  disableAppRow,
  enableAppRow,
  listDisabledApps,
  recordAudit,
  withSystem,
  type Database,
} from "@/lib/data-access"

export type AppResult =
  | { ok: true }
  | { ok: false; reason: "reason_required" | "no_change" }

// FR-76: connections to a disabled app are not valid for runs. A reason is
// required and the audit record is written in the same transaction.
export async function disableApp(
  db: Database,
  operator: string,
  app: string,
  reason: string
): Promise<AppResult> {
  return change(db, operator, app, reason, "disable_app")
}

export async function enableApp(
  db: Database,
  operator: string,
  app: string,
  reason: string
): Promise<AppResult> {
  return change(db, operator, app, reason, "enable_app")
}

export function disabledApps(db: Database) {
  return withSystem(db, "operator", listDisabledApps)
}

async function change(
  db: Database,
  operator: string,
  app: string,
  reason: string,
  action: "disable_app" | "enable_app"
): Promise<AppResult> {
  if (reason.trim() === "") {
    return { ok: false, reason: "reason_required" }
  }
  return withSystem(db, "operator", async (scope) => {
    const changed =
      action === "disable_app"
        ? await disableAppRow(
            scope,
            app,
            operator,
            reason.trim()
          )
        : await enableAppRow(scope, app)
    if (!changed) return { ok: false, reason: "no_change" }
    await recordAudit(scope, {
      target: app,
      operator,
      action,
      reason: reason.trim(),
    })
    return { ok: true }
  })
}
