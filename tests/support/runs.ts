import type { Database } from "@/lib/data-access"
import { claimRun } from "@/modules/runs"

// The oldest queued run, claimed as the worker does for its job.
export async function claimNext(db: Database) {
  const { rows } = await db.$client.query<{ id: string }>(
    "select id from runs where status = 'queued' order by queued_at limit 1"
  )
  return rows[0] ? claimRun(db, rows[0].id) : null
}
