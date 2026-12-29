import { loadConfig } from "@/lib/config"
import {
  createDatabase,
  type Database,
} from "@/lib/data-access"
import { resolveSession } from "@/modules/account"
import { resolveOperator } from "@/modules/operations"

import {
  operatorCookie,
  readCookie,
  sessionCookie,
} from "./session"

let database: Database | undefined

export function getDatabase() {
  database ??= createDatabase(
    loadConfig("web").env.DATABASE_URL,
    loadConfig("web").env.DATABASE_POOL_MAX
  ).db
  return database
}

// The account the request's session belongs to, or null when the request
// carries no live session.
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

// The operator of the request's operator session, or null.
export async function operatorContext(
  token: string | null | undefined
) {
  if (!token) return null
  const db = getDatabase()
  const operator = await resolveOperator(db, token)
  return operator ? { db, operator } : null
}

export const requestOperator = (request: Request) =>
  operatorContext(readCookie(request, operatorCookie))
