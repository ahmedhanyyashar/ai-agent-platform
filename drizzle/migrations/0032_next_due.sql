ALTER TABLE "agents" ADD COLUMN "next_due_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "agents_next_due_at" ON "agents" USING btree ("next_due_at") WHERE "agents"."next_due_at" is not null;--> statement-breakpoint
-- Existing scheduled agents are marked due now. Their exact next due time depends on
-- the account's time zone, so the first scheduler tick works it out and stores it.
UPDATE "agents" SET "next_due_at" = now()
FROM "agent_versions" v
WHERE v."agent_id" = "agents"."id" AND v."version" = "agents"."current_version"
  AND v."schedule" NOT IN ('manual', '{"kind":"manual"}');
