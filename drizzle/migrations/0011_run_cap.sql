-- BR-32: the platform-wide count of runs queued today. The function belongs
-- to a role that may read the time and status of every run, so it sees all
-- accounts under row-level security and returns only a number.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_counter') THEN
    CREATE ROLE platform_counter NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_counter TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE, CREATE ON SCHEMA public TO platform_counter;
--> statement-breakpoint
GRANT SELECT (status, queued_at) ON runs TO platform_counter;
--> statement-breakpoint
CREATE POLICY counter_access ON runs FOR SELECT TO platform_counter USING (true);
--> statement-breakpoint
CREATE FUNCTION runs_queued_today() RETURNS integer
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT count(*)::int FROM runs
    WHERE status <> 'skipped'
      AND queued_at >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
  $$;
--> statement-breakpoint
ALTER FUNCTION runs_queued_today() OWNER TO platform_counter;
--> statement-breakpoint
REVOKE ALL ON FUNCTION runs_queued_today() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION runs_queued_today() TO platform_account;
