import {
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"
import { runs } from "./runs"

// ENT-8: append only; the sequence number per run is the cursor of live
// updates.
export const runEvents = pgTable(
  "run_events",
  {
    runId: uuid("run_id").notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    sequence: integer("sequence").notNull(),
    at: timestamp("at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    step: text("step").notNull(),
    outcome: text("outcome", {
      enum: ["started", "succeeded", "failed", "refused"],
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.runId, table.accountId],
      foreignColumns: [runs.id, runs.accountId],
    }),
    primaryKey({ columns: [table.runId, table.sequence] }),
  ]
)
