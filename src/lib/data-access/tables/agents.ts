import {
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// ENT-2: the agent row; configuration versions arrive with the agent
// module.
export const agents = pgTable(
  "agents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  // the pair lets other tables prove an agent belongs to their account
  (table) => [
    unique("agents_id_account").on(
      table.id,
      table.accountId
    ),
  ]
)
