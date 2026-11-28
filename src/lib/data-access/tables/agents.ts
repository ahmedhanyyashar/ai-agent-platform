import {
  integer,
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
    image: text("image"),
    status: text("status", { enum: ["active", "paused"] })
      .notNull()
      .default("active"),
    // 0 for the skeleton agent, which has no saved configuration
    currentVersion: integer("current_version")
      .notNull()
      .default(0),
    // the last due time the scheduler has answered (SL-16)
    scheduleCursor: timestamp("schedule_cursor", {
      withTimezone: true,
    }),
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
