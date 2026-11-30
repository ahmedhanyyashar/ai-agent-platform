import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// A server-side session. The id is the SHA-256 of the token held in the
// browser's cookie, so a copy of the table cannot be used to sign in.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id),
  createdAt: timestamp("created_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  lastSeenAt: timestamp("last_seen_at", {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
  revokedAt: timestamp("revoked_at", {
    withTimezone: true,
  }),
})

// NFR-4: the sign-in requests of one client address in its current window.
// The key is a hash of the address, never the address itself.
export const signInLimits = pgTable("sign_in_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStartedAt: timestamp("window_started_at", {
    withTimezone: true,
  }).notNull(),
})
