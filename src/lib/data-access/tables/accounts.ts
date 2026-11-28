import {
  pgTable,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

// ENT-1: the tenant.
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
