import {
  insertSupportCount,
  recordAudit,
  withSystem,
  type Database,
} from "@/lib/data-access"

// FR-92: an operator records the open support items; the count, the time
// and the operator are stored and audited.
export async function recordSupportCount(
  db: Database,
  operator: string,
  openItems: number
) {
  if (!Number.isInteger(openItems) || openItems < 0) {
    return { ok: false as const }
  }
  await withSystem(db, "operator", async (scope) => {
    await insertSupportCount(scope, openItems, operator)
    await recordAudit(scope, {
      target: "support",
      operator,
      action: "support_count",
      reason: `${openItems} open support items`,
    })
  })
  return { ok: true as const }
}
