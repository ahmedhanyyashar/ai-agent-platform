CREATE TABLE "disabled_apps" (
	"app" text PRIMARY KEY NOT NULL,
	"disabled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"operator" text NOT NULL,
	"reason" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "operator_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"operator" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_counts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"open_items" integer NOT NULL,
	"operator" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_records" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "audit_records" ADD COLUMN "target" text;--> statement-breakpoint
-- Operator console (SL-28). Operators read run timing and failure reasons
-- and the metadata of accounts, never content. The three new tables belong to
-- no account and sit behind grants only.
GRANT SELECT, INSERT, DELETE ON operator_sessions TO platform_operator;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON disabled_apps TO platform_operator;
--> statement-breakpoint
GRANT SELECT ON disabled_apps TO platform_account, platform_gateway;
--> statement-breakpoint
GRANT SELECT, INSERT ON support_counts TO platform_operator;
--> statement-breakpoint
GRANT SELECT ON support_counts TO platform_auth;
--> statement-breakpoint
GRANT SELECT (due_at, started_at, queued_at, failure_reason, skip_reason, ended_at) ON runs TO platform_operator;
--> statement-breakpoint
GRANT SELECT (id, account_id) ON agents TO platform_operator;
--> statement-breakpoint
CREATE POLICY operator_access ON agents FOR SELECT TO platform_operator USING (true);
--> statement-breakpoint
GRANT SELECT (account_id, provider, email) ON identities TO platform_operator;
--> statement-breakpoint
CREATE POLICY operator_access ON identities FOR SELECT TO platform_operator USING (true);
