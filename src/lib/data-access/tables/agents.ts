import {
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// ENT-2: the agent row; configuration versions arrive with the agent
// module.
export const agents = pgTable("agents", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
