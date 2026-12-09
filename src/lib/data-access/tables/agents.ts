import { sql } from "drizzle-orm"
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// The agent row; configuration versions arrive with the agent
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
    // the last due time the scheduler has answered
    scheduleCursor: timestamp("schedule_cursor", {
      withTimezone: true,
    }),
    // the next due time (UTC) of the current schedule, kept when the
    // schedule is saved and advanced by the scheduler; null when manual.
    // Never later than the true next due time, so none is missed.
    nextDueAt: timestamp("next_due_at", {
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
    index("agents_next_due_at")
      .on(table.nextDueAt)
      .where(sql`${table.nextDueAt} is not null`),
    unique("agents_id_account").on(
      table.id,
      table.accountId
    ),
  ]
)
