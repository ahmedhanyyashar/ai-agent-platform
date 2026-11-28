ALTER TABLE "run_events" DROP CONSTRAINT "run_events_run_id_runs_id_fk";
--> statement-breakpoint
ALTER TABLE "runs" DROP CONSTRAINT "runs_agent_id_agents_id_fk";
--> statement-breakpoint
ALTER TABLE "agents" ADD CONSTRAINT "agents_id_account" UNIQUE("id","account_id");--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_id_account" UNIQUE("id","account_id");--> statement-breakpoint
ALTER TABLE "run_events" ADD CONSTRAINT "run_events_run_id_account_id_runs_id_account_id_fk" FOREIGN KEY ("run_id","account_id") REFERENCES "public"."runs"("id","account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_agent_id_account_id_agents_id_account_id_fk" FOREIGN KEY ("agent_id","account_id") REFERENCES "public"."agents"("id","account_id") ON DELETE no action ON UPDATE no action;
