import { drizzle } from "drizzle-orm/node-postgres"
import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres"
import type { PgDatabase } from "drizzle-orm/pg-core"
import { Pool } from "pg"

import * as schema from "./tables"

export type Executor = PgDatabase<
  NodePgQueryResultHKT,
  typeof schema
>

export function createDatabase(connectionString: string) {
  const pool = new Pool({ connectionString })
  return { db: drizzle(pool, { schema }), pool }
}

export type Database = ReturnType<
  typeof createDatabase
>["db"]
