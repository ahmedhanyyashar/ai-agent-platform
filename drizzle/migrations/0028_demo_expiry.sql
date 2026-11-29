-- SL-48: the deletion pipeline also finds demo accounts past their lifetime
-- (FR-89); the purger sees them as it sees accounts with a requested deletion.
GRANT SELECT (demo, created_at) ON accounts TO platform_purger;
--> statement-breakpoint
DROP POLICY purger_access ON accounts;
--> statement-breakpoint
CREATE POLICY purger_access ON accounts FOR ALL TO platform_purger
  USING (deletion_requested_at IS NOT NULL OR demo);
