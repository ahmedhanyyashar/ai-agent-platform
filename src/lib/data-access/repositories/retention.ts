import { sql } from "drizzle-orm"

import type { SystemScope } from "../context"

const batch = 1_000

const expiredRuns = (cutoff: Date, limit: number) => sql`
  select id from runs
  where status in ('completed', 'failed', 'cancelled', 'skipped')
    and coalesce(ended_at, queued_at) < ${cutoff}
  limit ${limit}`

// BR-20: removes the finished runs older than the cutoff with their events
// and results, a batch of runs at a time so one pass stays small however
// much has expired; and chat messages older than it. Counts per kind.
export async function purgeExpiredRuns(
  scope: SystemScope,
  cutoff: Date
) {
  const total = {
    runs: 0,
    events: 0,
    results: 0,
    messages: 0,
  }
  for (;;) {
    const ids = (
      await scope.tx.execute<{ id: string }>(
        expiredRuns(cutoff, batch)
      )
    ).rows.map((r) => r.id)
    if (ids.length === 0) break
    const list = sql.join(
      ids.map((id) => sql`${id}::uuid`),
      sql`, `
    )
    total.results +=
      (
        await scope.tx.execute(
          sql`delete from results where run_id in (${list})`
        )
      ).rowCount ?? 0
    total.events +=
      (
        await scope.tx.execute(
          sql`delete from run_events where run_id in (${list})`
        )
      ).rowCount ?? 0
    total.runs +=
      (
        await scope.tx.execute(
          sql`delete from runs where id in (${list})`
        )
      ).rowCount ?? 0
  }
  for (;;) {
    const n =
      (
        await scope.tx.execute(sql`
          delete from chat_messages where id in (
            select id from chat_messages
            where created_at < ${cutoff} limit ${batch})`)
      ).rowCount ?? 0
    total.messages += n
    if (n < batch) break
  }
  return total
}

// BR-29: removes creation sessions older than the cutoff that were neither
// saved nor discarded (a discarded one is already gone).
export async function purgeExpiredSessions(
  scope: SystemScope,
  cutoff: Date
) {
  let total = 0
  for (;;) {
    const n =
      (
        await scope.tx.execute(sql`
          delete from creation_sessions where id in (
            select id from creation_sessions
            where status <> 'saved' and created_at < ${cutoff}
            limit ${batch})`)
      ).rowCount ?? 0
    total += n
    if (n < batch) return total
  }
}

// NFR-4: removes sessions that can no longer sign anyone in (revoked, idle
// since `idleBefore` or created before `createdBefore`), operator sessions
// created before `operatorBefore`, and sign-in limit rows whose window began
// before `limitBefore`. Counts per kind.
export async function purgeExpiredSignIns(
  scope: SystemScope,
  cutoffs: {
    idleBefore: Date
    createdBefore: Date
    operatorBefore: Date
    limitBefore: Date
  }
) {
  const sessions =
    (
      await scope.tx.execute(sql`
        delete from sessions
        where revoked_at is not null
          or last_seen_at < ${cutoffs.idleBefore}
          or created_at < ${cutoffs.createdBefore}`)
    ).rowCount ?? 0
  const operatorSessions =
    (
      await scope.tx.execute(sql`
        delete from operator_sessions
        where created_at < ${cutoffs.operatorBefore}`)
    ).rowCount ?? 0
  const limits =
    (
      await scope.tx.execute(sql`
        delete from sign_in_limits
        where window_started_at < ${cutoffs.limitBefore}`)
    ).rowCount ?? 0
  return { sessions: sessions + operatorSessions, limits }
}
