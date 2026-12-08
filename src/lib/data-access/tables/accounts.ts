import {
  boolean,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { plans } from "./plans"

// The tenant.
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  timezone: text("timezone").notNull().default("UTC"),
  // set while the account is suspended
  suspendedAt: timestamp("suspended_at", {
    withTimezone: true,
  }),
  // set when the user confirms deletion; the pipeline removes the account
  // and its data afterwards
  deletionRequestedAt: timestamp("deletion_requested_at", {
    withTimezone: true,
  }),
  // a throwaway account made by Try the demo; deleted after its
  // configured lifetime
  demo: boolean("demo").notNull().default(false),
  // a hash of the client address that made a demo account, for the rate
  // limit; never the address itself
  demoOrigin: text("demo_origin"),
  plan: text("plan")
    .notNull()
    .default("default")
    .references(() => plans.name),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})
