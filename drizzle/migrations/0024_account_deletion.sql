ALTER TABLE "accounts" ADD COLUMN "deletion_requested_at" timestamp with time zone;--> statement-breakpoint
-- The purger identity (SL-27) deletes the rows of accounts whose deletion
-- was requested, in every table that carries an account id except the audit
-- records, and sees no other account.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_purger') THEN
    CREATE ROLE platform_purger NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_purger TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO platform_purger;
--> statement-breakpoint
GRANT SELECT (id, deletion_requested_at), DELETE ON accounts TO platform_purger;
--> statement-breakpoint
CREATE POLICY purger_access ON accounts FOR ALL TO platform_purger
  USING (deletion_requested_at IS NOT NULL);
--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT c.table_name FROM information_schema.columns c
    JOIN information_schema.tables x
      ON x.table_schema = c.table_schema AND x.table_name = c.table_name
    WHERE c.table_schema = 'public' AND c.column_name = 'account_id'
      AND x.table_type = 'BASE TABLE' AND c.table_name <> 'audit_records'
  LOOP
    EXECUTE format('GRANT SELECT, DELETE ON %I TO platform_purger', t);
    EXECUTE format(
      'CREATE POLICY purger_access ON %I FOR ALL TO platform_purger USING (account_id IN (SELECT id FROM accounts))',
      t);
  END LOOP;
END
$$;
