CREATE TABLE "audit_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"operator" text NOT NULL,
	"action" text NOT NULL,
	"reason" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- The operator identity (SL-26, SL-28): account metadata, the status of runs
-- and never their content. It suspends accounts, cancels queued runs, ends
-- sessions and appends audit records; nothing else.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_operator') THEN
    CREATE ROLE platform_operator NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_operator TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO platform_operator;
--> statement-breakpoint
GRANT SELECT ON accounts TO platform_operator;
--> statement-breakpoint
GRANT UPDATE (suspended_at) ON accounts TO platform_operator;
--> statement-breakpoint
GRANT SELECT (id, account_id, status) ON runs TO platform_operator;
--> statement-breakpoint
GRANT UPDATE (status, ended_at, lease_owner, lease_expires_at) ON runs TO platform_operator;
--> statement-breakpoint
GRANT SELECT (id, account_id, revoked_at) ON sessions TO platform_operator;
--> statement-breakpoint
GRANT UPDATE (revoked_at) ON sessions TO platform_operator;
--> statement-breakpoint
GRANT SELECT, INSERT ON audit_records TO platform_operator;
--> statement-breakpoint
-- An account context has no policy on the table, so it reads no row.
GRANT SELECT ON audit_records TO platform_account;
--> statement-breakpoint
ALTER TABLE audit_records ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE audit_records FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY operator_access ON audit_records FOR ALL TO platform_operator USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY operator_access ON accounts FOR ALL TO platform_operator USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY operator_access ON runs FOR ALL TO platform_operator USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY operator_access ON sessions FOR ALL TO platform_operator USING (true) WITH CHECK (true);
