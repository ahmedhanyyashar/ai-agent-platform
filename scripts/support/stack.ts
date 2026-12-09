import { migrate } from "drizzle-orm/node-postgres/migrator"
import type { Pool } from "pg"

import { createDatabase } from "@/lib/data-access"
import { installJobQueue } from "@/lib/jobs"

// Shared by the load test and the drills, which run against the
// development stack's throwaway database (docker/compose.test.yaml).

export const databaseUrl = () => {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")
  return url
}

// A fresh, migrated database: every table and the job queue are emptied.
export async function freshStack() {
  const url = databaseUrl()
  const { db, pool } = createDatabase(url)
  await migrate(db, {
    migrationsFolder: "drizzle/migrations",
  })
  await installJobQueue(url)
  await pool.query(
    "truncate run_events, runs, agents, accounts, audit_records cascade"
  )
  await pool.query("delete from sign_in_limits")
  await pool.query("delete from pgboss.job")
  return { db, pool }
}

// A database whose pool holds up to `max` connections.
export function sizedDatabase(max: number) {
  const store = createDatabase(databaseUrl())
  ;(
    store.pool as Pool & { options: { max: number } }
  ).options.max = max
  return store
}

export function percentile(values: number[], p: number) {
  if (values.length === 0) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  const index = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  )
  return sorted[Math.max(0, index)]
}

export const seconds = (ms: number) =>
  Number.isFinite(ms) ? (ms / 1000).toFixed(2) : "n/a"

export async function inPool<T>(
  items: T[],
  width: number,
  work: (item: T, index: number) => Promise<unknown>
) {
  let next = 0
  await Promise.all(
    Array.from({ length: width }, async () => {
      for (;;) {
        const i = next++
        if (i >= items.length) return
        await work(items[i], i)
      }
    })
  )
}
