import {
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

// ENT-1: the tenant.
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  timezone: text("timezone").notNull().default("UTC"),
  // set while the account is suspended (SL-26)
  suspendedAt: timestamp("suspended_at", {
    withTimezone: true,
  }),
  plan: text("plan").notNull().default("default"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
