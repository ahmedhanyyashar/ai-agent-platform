import {
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

import { accounts } from "./accounts"

// Connections. The credential is not here: it lives in the vault under this id.
export const connections = pgTable(
  "connections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    app: text("app").notNull(),
    permissions: text("permissions").array().notNull(),
    status: text("status", {
      enum: [
        "connected",
        "expired",
        "revoked",
        "disconnecting",
      ],
    })
      .notNull()
      .default("connected"),
    connectedAt: timestamp("connected_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("connections_account_app").on(
      table.accountId,
      table.app
    ),
  ]
)
