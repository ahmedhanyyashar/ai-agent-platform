import { migrate } from "drizzle-orm/node-postgres/migrator"

import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"
import {
  closeJobSenders,
  installJobQueue,
} from "@/lib/jobs"

// The database of docker/compose.test.yaml, migrated. `reset` empties every
// table and the job queue, so integration tests run one file at a time.
export async function testDatabase() {
  const url = loadConfig("migrate").env.DATABASE_URL
  const { db, pool } = createDatabase(url)
  await migrate(db, {
    migrationsFolder: "drizzle/migrations",
  })
  await installJobQueue(url)
  return {
    db,
    pool,
    reset: async () => {
      await pool.query(
        "truncate run_events, runs, agents, accounts, audit_records cascade"
      )
      await pool.query("delete from sign_in_limits")
      await pool.query("delete from pgboss.job")
    },
    close: async () => {
      await closeJobSenders()
      await pool.end()
    },
  }
}
