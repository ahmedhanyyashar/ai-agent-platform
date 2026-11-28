import { loadConfig } from "@/lib/config"
import {
  createDatabase,
  type Database,
} from "@/lib/data-access"
import { resolveSession } from "@/modules/account"

import { readCookie, sessionCookie } from "./session"

let database: Database | undefined

export function getDatabase() {
  database ??= createDatabase(
    loadConfig("web").env.DATABASE_URL
  ).db
  return database
}

// The account the request's session belongs to, or null when the request
// carries no live session (FR-4, FR-94).
export function requestContext(request: Request) {
  return sessionContext(readCookie(request, sessionCookie))
}

export async function sessionContext(
  token: string | null | undefined
) {
  if (!token) return null
  const db = getDatabase()
  const session = await resolveSession(db, token)
  return session
    ? { db, accountId: session.accountId }
    : null
}
