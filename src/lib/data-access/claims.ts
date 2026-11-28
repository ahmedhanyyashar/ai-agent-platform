import { and, eq, sql } from "drizzle-orm"

import type { SystemScope } from "./context"
import { runs } from "./tables"

// Takes the oldest queued run. Concurrent workers skip rows another worker
// has locked, so no run is claimed twice.
export async function claimQueuedRun(
  scope: SystemScope,
  workerId: string,
  leaseSeconds: number
) {
  const result = await scope.tx.execute<{ id: string }>(sql`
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
  const [row] = await scope.tx
    .select()
    .from(runs)
    .where(eq(runs.id, id))
  return row
}

// False when the lease is no longer this worker's.
export async function extendLease(
  scope: SystemScope,
  runId: string,
  workerId: string,
  leaseSeconds: number
) {
  const rows = await scope.tx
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
