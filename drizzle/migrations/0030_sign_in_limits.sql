CREATE TABLE "sign_in_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
-- The sign-in limit (SL-53) belongs to no account and sits behind grants
-- only: the auth identity counts requests, and the retention identity removes
-- expired limit rows and expired sessions in the scheduler's upkeep.
GRANT SELECT, INSERT, UPDATE ON sign_in_limits TO platform_auth;
--> statement-breakpoint
GRANT SELECT (key, window_started_at), DELETE ON sign_in_limits TO platform_retention;
--> statement-breakpoint
GRANT SELECT (id, created_at, last_seen_at, revoked_at), DELETE ON sessions TO platform_retention;
--> statement-breakpoint
GRANT SELECT (id, created_at), DELETE ON operator_sessions TO platform_retention;
--> statement-breakpoint
CREATE POLICY retention_access ON sessions FOR ALL TO platform_retention USING (true) WITH CHECK (true);
