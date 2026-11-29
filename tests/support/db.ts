import { migrate } from "drizzle-orm/node-postgres/migrator"

import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"

// The database of docker/compose.test.yaml, migrated. `reset` empties every
// table, so integration tests run one file at a time.
export async function testDatabase() {
  const { db, pool } = createDatabase(
    loadConfig("migrate").env.DATABASE_URL
  )
  await migrate(db, {
    migrationsFolder: "drizzle/migrations",
  })
  return {
    db,
    pool,
    reset: async () => {
      await pool.query(
        "truncate run_events, runs, agents, accounts, audit_records cascade"
      )
    },
    close: () => pool.end(),
  }
}
