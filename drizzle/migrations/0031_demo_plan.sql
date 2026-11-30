-- FR-88: a demo account starts with three sample agents, so its plan leaves
-- room to create more (P-7 stays the default plan's quota).
INSERT INTO plans (name, agents_quota, runs_quota_per_month) VALUES ('demo', 6, 100);
--> statement-breakpoint
GRANT SELECT (request_key) ON runs TO platform_counter;
--> statement-breakpoint
-- The run history of a demo workspace is sample data, made without a model
-- call, so it does not count against the daily run cap (P-16).
CREATE OR REPLACE FUNCTION runs_queued_today() RETURNS integer
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT count(*)::int FROM runs
    WHERE status <> 'skipped'
      AND (request_key IS NULL OR request_key NOT LIKE 'sample-history:%')
      AND queued_at >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
  $$;
