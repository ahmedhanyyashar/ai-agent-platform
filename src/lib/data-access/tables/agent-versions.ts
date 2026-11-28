import {
  foreignKey,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"
import { agents } from "./agents"

// ENT-2 configuration versions (BR-10). A row is never changed after it is
// written; a save adds the next version.
export const agentVersions = pgTable(
  "agent_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    agentId: uuid("agent_id").notNull(),
    version: integer("version").notNull(),
    name: text("name").notNull(),
    image: text("image"),
    description: text("description").notNull().default(""),
    objective: text("objective").notNull(),
    instructions: text("instructions").notNull(),
    outputFormat: text("output_format").notNull(),
    skills: jsonb("skills")
      .$type<{ app: string; actions: string[] }[]>()
      .notNull()
      .default([]),
    // "manual" until scheduling gives it a structure (SL-15)
    schedule: text("schedule").notNull().default("manual"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("agent_versions_agent_version").on(
      table.agentId,
      table.version
    ),
    foreignKey({
      columns: [table.agentId, table.accountId],
      foreignColumns: [agents.id, agents.accountId],
    }),
  ]
)
