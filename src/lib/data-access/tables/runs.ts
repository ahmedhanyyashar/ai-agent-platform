import { sql } from "drizzle-orm"
import {
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"
import { agents } from "./agents"

// ENT-7. At most one non-terminal run per agent.
export const runs = pgTable(
  "runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agents.id),
    status: text("status", {
      enum: [
        "queued",
        "running",
        "completed",
        "failed",
        "cancelled",
        "skipped",
      ],
    })
      .notNull()
      .default("queued"),
    failureReason: text("failure_reason"),
    queuedAt: timestamp("queued_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    startedAt: timestamp("started_at", {
      withTimezone: true,
    }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    leaseOwner: text("lease_owner"),
    leaseExpiresAt: timestamp("lease_expires_at", {
      withTimezone: true,
    }),
  },
  (table) => [
    uniqueIndex("runs_one_open_per_agent")
      .on(table.agentId)
      .where(sql`${table.status} in ('queued', 'running')`),
  ]
)
