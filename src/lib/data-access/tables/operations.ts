import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

// An operator's session. The id is the hash of the cookie's token.
export const operatorSessions = pgTable(
  "operator_sessions",
  {
    id: text("id").primaryKey(),
    operator: text("operator").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  }
)

// An app an operator disabled; connections to it are not valid for
// runs. Shared by every account.
export const disabledApps = pgTable("disabled_apps", {
  app: text("app").primaryKey(),
  disabledAt: timestamp("disabled_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  operator: text("operator").notNull(),
  reason: text("reason").notNull(),
})

// The open support items an operator recorded, newest last.
export const supportCounts = pgTable("support_counts", {
  id: uuid("id").primaryKey().defaultRandom(),
  openItems: integer("open_items").notNull(),
  operator: text("operator").notNull(),
  recordedAt: timestamp("recorded_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
})
