-- The retention identity (SL-29) removes runs, events, results, chat
-- messages and unsaved creation sessions past their retention (BR-20, BR-29).
-- It sees only what it needs to decide and deletes nothing else.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_retention') THEN
    CREATE ROLE platform_retention NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_retention TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO platform_retention;
--> statement-breakpoint
GRANT SELECT (id, status, queued_at, ended_at), DELETE ON runs TO platform_retention;
--> statement-breakpoint
GRANT SELECT (run_id), DELETE ON run_events TO platform_retention;
--> statement-breakpoint
GRANT SELECT (run_id), DELETE ON results TO platform_retention;
--> statement-breakpoint
GRANT SELECT (id, created_at), DELETE ON chat_messages TO platform_retention;
--> statement-breakpoint
GRANT SELECT (id, status, created_at), DELETE ON creation_sessions TO platform_retention;
--> statement-breakpoint
CREATE POLICY retention_access ON runs FOR ALL TO platform_retention USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY retention_access ON run_events FOR ALL TO platform_retention USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY retention_access ON results FOR ALL TO platform_retention USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY retention_access ON chat_messages FOR ALL TO platform_retention USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE POLICY retention_access ON creation_sessions FOR ALL TO platform_retention USING (true) WITH CHECK (true);
