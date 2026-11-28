CREATE TABLE "agent_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"agent_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"name" text NOT NULL,
	"image" text,
	"description" text DEFAULT '' NOT NULL,
	"objective" text NOT NULL,
	"instructions" text NOT NULL,
	"output_format" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_versions_agent_version" UNIQUE("agent_id","version")
);
--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "image" text;--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "current_version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_versions" ADD CONSTRAINT "agent_versions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_versions" ADD CONSTRAINT "agent_versions_agent_id_account_id_agents_id_account_id_fk" FOREIGN KEY ("agent_id","account_id") REFERENCES "public"."agents"("id","account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Versions are append-only: an account may read and add its own rows, never
-- change or remove them.
GRANT SELECT, INSERT ON agent_versions TO platform_account;
--> statement-breakpoint
GRANT SELECT ON agent_versions TO platform_worker;
--> statement-breakpoint
ALTER TABLE agent_versions ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE agent_versions FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY account_isolation ON agent_versions FOR ALL TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY worker_access ON agent_versions FOR SELECT TO platform_worker USING (true);
