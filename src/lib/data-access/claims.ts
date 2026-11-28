import { and, eq, sql } from "drizzle-orm"

import type { Executor } from "./client"
import { runs } from "./tables"

// Takes the oldest queued run. Concurrent workers skip rows another worker
// has locked, so no run is claimed twice.
export async function claimQueuedRun(
  db: Executor,
  workerId: string,
  leaseSeconds: number
) {
  const result = await db.execute<{ id: string }>(sql`
    update ${runs}
    set status = 'running',
        started_at = now(),
        lease_owner = ${workerId},
        lease_expires_at = now() + make_interval(secs => ${leaseSeconds})
    where id = (
      select id from ${runs}
      where status = 'queued'
      order by queued_at
      for update skip locked
      limit 1
    )
    returning id`)
  const id = result.rows[0]?.id
  if (!id) return null
  const [row] = await db
    .select()
    .from(runs)
    .where(eq(runs.id, id))
  return row
}

// False when the lease is no longer this worker's.
export async function extendLease(
  db: Executor,
  runId: string,
  workerId: string,
  leaseSeconds: number
) {
  const rows = await db
    .update(runs)
    .set({
      leaseExpiresAt: sql`now() + make_interval(secs => ${leaseSeconds})`,
    })
    .where(
      and(
        eq(runs.id, runId),
        eq(runs.status, "running"),
        eq(runs.leaseOwner, workerId)
      )
    )
    .returning({ id: runs.id })
  return rows.length === 1
}
