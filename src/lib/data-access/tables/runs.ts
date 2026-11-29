import { sql } from "drizzle-orm"
import {
  foreignKey,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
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
    agentId: uuid("agent_id").notNull(),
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
    // the configuration version the run started with (BR-10)
    agentVersion: integer("agent_version")
      .notNull()
      .default(0),
    // lets a repeated request return the run it already made
    requestKey: text("request_key"),
    // the "app.action" pairs the run may perform, fixed when it is
    // requested (BR-3), and whether it may write (chat is read-only)
    permissionSnapshot: text("permission_snapshot")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    mode: text("mode", { enum: ["run", "read_only"] })
      .notNull()
      .default("run"),
    // set for a scheduled run: the due time it answers (FR-35); a skipped
    // run keeps the reason it did not start (FR-36, FR-37)
    dueAt: timestamp("due_at", { withTimezone: true }),
    skipReason: text("skip_reason"),
    failureReason: text("failure_reason"),
    failureExplanation: text("failure_explanation"),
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
  // a run and its agent, and a run and its events, share one account
  (table) => [
    unique("runs_id_account").on(table.id, table.accountId),
    foreignKey({
      columns: [table.agentId, table.accountId],
      foreignColumns: [agents.id, agents.accountId],
    }),
    uniqueIndex("runs_request_key")
      .on(table.accountId, table.requestKey)
      .where(sql`${table.requestKey} is not null`),
    // one run per due time, so two schedulers cannot both answer it
    uniqueIndex("runs_one_per_due_time")
      .on(table.agentId, table.dueAt)
      .where(sql`${table.dueAt} is not null`),
    uniqueIndex("runs_one_open_per_agent")
      .on(table.agentId)
      .where(
        sql`${table.status} in ('queued', 'running') and ${table.mode} = 'run'`
      ),
  ]
)
