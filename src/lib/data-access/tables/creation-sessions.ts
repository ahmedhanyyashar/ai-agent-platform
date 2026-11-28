import {
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

export type ClarificationStep = {
  question: string
  options: string[]
  answer: string | null
}

// ENT-10: a prompt, its clarification questions and answers, and the draft.
export const creationSessions = pgTable(
  "creation_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    prompt: text("prompt").notNull(),
    steps: jsonb("steps")
      .$type<ClarificationStep[]>()
      .notNull()
      .default([]),
    draft: jsonb("draft").$type<Record<string, unknown>>(),
    status: text("status", {
      enum: [
        "clarifying",
        "generating",
        "draft_ready",
        "failed",
        "saved",
      ],
    })
      .notNull()
      .default("generating"),
    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  }
)
