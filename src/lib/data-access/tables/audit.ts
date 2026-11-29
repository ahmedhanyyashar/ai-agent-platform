import {
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

// FR-74, FR-75: who acted on an account, when and why. Operators append and
// read; no one changes or deletes a record. The account id is not a foreign
// key, so a record outlives the account it names.
export const auditRecords = pgTable("audit_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  // null for an action on no account (an app, the support count)
  accountId: uuid("account_id"),
  // what the action named when it named no account
  target: text("target"),
  operator: text("operator").notNull(),
  action: text("action").notNull(),
  reason: text("reason").notNull(),
  at: timestamp("at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
