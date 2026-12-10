import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// One record per model call, kept for metering and budgets. It holds
// counts and the outcome, never the prompt or the reply.
export const modelUsage = pgTable("model_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id),
  runId: uuid("run_id"),
  purpose: text("purpose").notNull(),
  // the model that served the call; null on records from before it was kept
  model: text("model"),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens")
    .notNull()
    .default(0),
  outcome: text("outcome", {
    enum: ["ok", "transient", "invalid", "budget"],
  }).notNull(),
  at: timestamp("at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
