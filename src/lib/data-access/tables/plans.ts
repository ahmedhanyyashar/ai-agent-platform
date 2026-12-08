import { integer, pgTable, text } from "drizzle-orm/pg-core"

// The quota values of a plan. Reference data shared by every
// account; accounts read it and only an operator changes it.
export const plans = pgTable("plans", {
  name: text("name").primaryKey(),
  agentsQuota: integer("agents_quota").notNull(),
  runsQuotaPerMonth: integer(
    "runs_quota_per_month"
  ).notNull(),
})
