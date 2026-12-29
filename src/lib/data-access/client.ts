import { drizzle } from "drizzle-orm/node-postgres"
import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres"
import type { PgDatabase } from "drizzle-orm/pg-core"
import { Pool } from "pg"

import * as schema from "./tables"

export type Executor = PgDatabase<
  NodePgQueryResultHKT,
  typeof schema
>

// A database that does not answer fails a request after these limits; node-pg
// otherwise waits for a connection and for a reply without end.
const connectionTimeoutMs = 5_000
const queryTimeoutMs = 30_000

// `max` is the most connections this process holds; the database allows few
// (25 on db-f1-micro), shared by every process.
export function createDatabase(
  connectionString: string,
  max = 3
) {
  const pool = new Pool({
    connectionString,
    max,
    connectionTimeoutMillis: connectionTimeoutMs,
    query_timeout: queryTimeoutMs,
  })
  return { db: drizzle(pool, { schema }), pool }
}

export type Database = ReturnType<
  typeof createDatabase
>["db"]
