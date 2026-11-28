-- Row-level isolation (AD-2). The application connects as the migration
-- owner and, per transaction, switches to one of two roles:
--   platform_account  sees only the rows of the account set in app.account_id
--   platform_worker   the worker's identity: claims and journals every account's runs
-- An unset account context matches no row.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_account') THEN
    CREATE ROLE platform_account NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_worker') THEN
    CREATE ROLE platform_worker NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_account, platform_worker TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO platform_account, platform_worker;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON accounts, agents, runs TO platform_account;
--> statement-breakpoint
GRANT SELECT, INSERT ON run_events TO platform_account;
--> statement-breakpoint
GRANT SELECT ON agents TO platform_worker;
--> statement-breakpoint
GRANT SELECT, UPDATE ON runs TO platform_worker;
--> statement-breakpoint
GRANT SELECT, INSERT ON run_events TO platform_worker;
--> statement-breakpoint
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE accounts FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE agents FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE runs ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE runs FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE run_events ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE run_events FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY account_isolation ON accounts FOR ALL TO platform_account
  USING (id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY account_isolation ON agents FOR ALL TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY account_isolation ON runs FOR ALL TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY account_isolation ON run_events FOR ALL TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid)
  WITH CHECK (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY worker_access ON agents FOR ALL TO platform_worker USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY worker_access ON runs FOR ALL TO platform_worker USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY worker_access ON run_events FOR ALL TO platform_worker USING (true) WITH CHECK (true);
