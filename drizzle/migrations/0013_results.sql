CREATE TABLE "results" (
	"run_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"sections" jsonb NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "results_run_id_pk" PRIMARY KEY("run_id")
);
--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_run_id_account_id_runs_id_account_id_fk" FOREIGN KEY ("run_id","account_id") REFERENCES "public"."runs"("id","account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- A result is read by its account and written once by the worker.
GRANT SELECT ON results TO platform_account;
--> statement-breakpoint
GRANT SELECT, INSERT ON results TO platform_worker;
--> statement-breakpoint
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE results FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY account_isolation ON results FOR SELECT TO platform_account
  USING (account_id = nullif(current_setting('app.account_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY worker_access ON results FOR ALL TO platform_worker USING (true) WITH CHECK (true);
--> statement-breakpoint
CREATE FUNCTION forbid_result_update() RETURNS trigger
  LANGUAGE plpgsql AS $$
  BEGIN
    RAISE EXCEPTION 'a result cannot be changed';
  END
  $$;
--> statement-breakpoint
CREATE TRIGGER results_are_final
  BEFORE UPDATE ON results
  FOR EACH ROW
  EXECUTE FUNCTION forbid_result_update();
