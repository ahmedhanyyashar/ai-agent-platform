import { parameters } from "@/lib/config"
import {
  failStuckRuns,
  withSystem,
  type Database,
} from "@/lib/data-access"

// Ends runs whose worker is gone: past the time limit they fail with
// timed_out, with a lapsed lease before that with service_error (FR-45).
export function reapStuckRuns(
  db: Database,
  now = new Date()
) {
  return withSystem(db, "worker", (scope) =>
    failStuckRuns(
      scope,
      now,
      parameters.runTimeLimitMinutes * 60
    )
  )
}
