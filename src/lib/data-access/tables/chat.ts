import {
  foreignKey,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"
import { agents } from "./agents"

// ENT-11: one chat thread per agent.
export const chatThreads = pgTable(
  "chat_threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    agentId: uuid("agent_id").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("chat_threads_agent").on(table.agentId),
    unique("chat_threads_id_account").on(
      table.id,
      table.accountId
    ),
    foreignKey({
      columns: [table.agentId, table.accountId],
      foreignColumns: [agents.id, agents.accountId],
    }),
  ]
)

// ENT-12: the messages of a thread, oldest first by creation time.
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    threadId: uuid("thread_id").notNull(),
    role: text("role", {
      enum: ["user", "agent"],
    }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.threadId, table.accountId],
      foreignColumns: [
        chatThreads.id,
        chatThreads.accountId,
      ],
    }),
  ]
)
