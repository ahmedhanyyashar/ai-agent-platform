import { migrate } from "drizzle-orm/node-postgres/migrator"

import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"

const { env } = loadConfig("migrate")
const { db, pool } = createDatabase(env.DATABASE_URL)

try {
  await migrate(db, {
    migrationsFolder: "drizzle/migrations",
  })
  console.log("migrations applied")
} finally {
  await pool.end()
}
