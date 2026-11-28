ALTER TABLE "agents" ADD COLUMN "schedule_cursor" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "due_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "skip_reason" text;--> statement-breakpoint
CREATE UNIQUE INDEX "runs_one_per_due_time" ON "runs" USING btree ("agent_id","due_at") WHERE "runs"."due_at" is not null;