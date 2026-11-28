CREATE TABLE "plans" (
	"name" text PRIMARY KEY NOT NULL,
	"agents_quota" integer NOT NULL,
	"runs_quota_per_month" integer NOT NULL
);
--> statement-breakpoint
-- The plan every account is on (P-7, P-8); an operator changes the values.
INSERT INTO plans (name, agents_quota, runs_quota_per_month) VALUES ('default', 3, 100);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_plan_plans_name_fk" FOREIGN KEY ("plan") REFERENCES "public"."plans"("name") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
-- Accounts read the quotas of their plan and never change them.
GRANT SELECT ON plans TO platform_account;
