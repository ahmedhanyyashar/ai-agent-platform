import {
  serviceCounts,
  withSystem,
  type Database,
} from "@/lib/data-access"

// NFR-3: a scheduled run is on time when it starts within 60 seconds of its
// due time.
const onTimeSeconds = 60

// FR-72: start punctuality, failures by reason code and queue depth for a
// period; the share is null when no scheduled run started in it.
export async function serviceView(
  db: Database,
  from: Date,
  to: Date
) {
  const counts = await withSystem(db, "operator", (scope) =>
    serviceCounts(scope, from, to, onTimeSeconds)
  )
  return {
    ...counts,
    onTimeShare:
      counts.scheduled === 0
        ? null
        : counts.onTime / counts.scheduled,
  }
}
