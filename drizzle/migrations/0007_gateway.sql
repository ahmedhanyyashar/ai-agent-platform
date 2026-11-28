ALTER TABLE "runs" ADD COLUMN "permission_snapshot" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "mode" text DEFAULT 'run' NOT NULL;--> statement-breakpoint
-- The action gateway's identity: it reads a run to check it is still live
-- and what it may do, and journals every attempted action.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'platform_gateway') THEN
    CREATE ROLE platform_gateway NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT platform_gateway TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO platform_gateway;
--> statement-breakpoint
GRANT SELECT ON runs TO platform_gateway;
--> statement-breakpoint
GRANT SELECT, INSERT ON run_events TO platform_gateway;
--> statement-breakpoint
CREATE POLICY gateway_access ON runs FOR SELECT TO platform_gateway USING (true);
--> statement-breakpoint
CREATE POLICY gateway_access ON run_events FOR ALL TO platform_gateway USING (true) WITH CHECK (true);
