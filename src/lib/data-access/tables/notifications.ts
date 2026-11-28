import {
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// In-product notifications (FR-28, FR-66) until the related item is viewed.
// The run and agent ids are plain values: a deleted agent takes its
// notifications with it in the same transaction.
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id),
  kind: text("kind", {
    enum: ["run_failed", "connection_lost"],
  }).notNull(),
  runId: uuid("run_id"),
  agentId: uuid("agent_id"),
  app: text("app"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  viewedAt: timestamp("viewed_at", { withTimezone: true }),
})
