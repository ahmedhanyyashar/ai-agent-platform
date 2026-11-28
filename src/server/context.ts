import { loadConfig } from "@/lib/config"
import {
  accounts,
  agents,
  createDatabase,
  type Database,
} from "@/lib/data-access"

// Until sign-in exists, every request acts for one fixed account that owns
// one agent.
export const skeletonAccountId =
  "00000000-0000-4000-8000-000000000001"
export const skeletonAgentId =
  "00000000-0000-4000-8000-000000000002"

let database: Database | undefined

export function getDatabase() {
  database ??= createDatabase(
    loadConfig("web").env.DATABASE_URL
  ).db
  return database
}

export async function requestContext() {
  const db = getDatabase()
  await db
    .insert(accounts)
    .values({ id: skeletonAccountId })
    .onConflictDoNothing()
  await db
    .insert(agents)
    .values({
      id: skeletonAgentId,
      accountId: skeletonAccountId,
      name: "No-op agent",
    })
    .onConflictDoNothing()
  return { db, accountId: skeletonAccountId }
}
