-- BR-9, FR-50: a finished run and its events never change. A finished run
-- takes no update, and an event takes no update and cannot be added to a
-- finished run. Deletion stays possible for retention and account deletion.
CREATE FUNCTION forbid_finished_run_update() RETURNS trigger
  LANGUAGE plpgsql AS $$
  BEGIN
    RAISE EXCEPTION 'a finished run cannot be changed';
  END
  $$;
--> statement-breakpoint
CREATE TRIGGER finished_run_is_final
  BEFORE UPDATE ON runs
  FOR EACH ROW
  WHEN (OLD.status IN ('completed', 'failed', 'cancelled', 'skipped'))
  EXECUTE FUNCTION forbid_finished_run_update();
--> statement-breakpoint
CREATE FUNCTION forbid_event_change() RETURNS trigger
  LANGUAGE plpgsql AS $$
  BEGIN
    IF TG_OP = 'UPDATE' THEN
      RAISE EXCEPTION 'a run event cannot be changed';
    END IF;
    IF EXISTS (
      SELECT 1 FROM runs
      WHERE id = NEW.run_id
        AND status IN ('completed', 'failed', 'cancelled', 'skipped')
    ) THEN
      RAISE EXCEPTION 'a finished run takes no further events';
    END IF;
    RETURN NEW;
  END
  $$;
--> statement-breakpoint
CREATE TRIGGER run_events_are_final
  BEFORE INSERT OR UPDATE ON run_events
  FOR EACH ROW
  EXECUTE FUNCTION forbid_event_change();
