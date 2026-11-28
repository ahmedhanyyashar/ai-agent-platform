CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"run_id" uuid,
	"agent_id" uuid,
	"app" text,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"viewed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- An account reads, marks viewed and removes its notifications; the worker
-- and the gateway only add them.
GRANT SELECT, DELETE ON notifications TO platform_account;
--> statement-breakpoint
GRANT UPDATE (viewed_at) ON notifications TO platform_account;
--> statement-breakpoint
GRANT INSERT ON notifications TO platform_worker, platform_gateway;
--> statement-breakpoint
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY account_isolation ON notifications FOR ALL TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY worker_insert ON notifications FOR INSERT TO platform_worker WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY gateway_insert ON notifications FOR INSERT TO platform_gateway WITH CHECK (true);
