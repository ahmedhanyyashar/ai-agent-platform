import {
  foreignKey,
  jsonb,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"
import { runs } from "./runs"

// ENT-9: written once, when the run completes, and never changed (BR-9).
export const results = pgTable(
  "results",
  {
    runId: uuid("run_id").notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    sections: jsonb("sections")
      .$type<unknown[]>()
      .notNull(),
    references: jsonb("references")
      .$type<unknown[]>()
      .notNull()
      .default([]),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.runId] }),
    foreignKey({
      columns: [table.runId, table.accountId],
      foreignColumns: [runs.id, runs.accountId],
    }),
  ]
)
