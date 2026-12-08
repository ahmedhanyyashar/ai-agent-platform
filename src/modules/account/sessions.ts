import { createHash, randomBytes } from "node:crypto"

import { parameters } from "@/lib/config"
import {
  findLiveSession,
  insertSession,
  revokeAccountSessions,
  revokeSession,
  touchSession,
  withSystem,
  type Database,
} from "@/lib/data-access"

const day = 24 * 60 * 60 * 1000

function hash(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

// Returns the token for the browser's cookie; only its hash is stored.
export async function createSession(
  db: Database,
  accountId: string
) {
  const token = randomBytes(32).toString("base64url")
  await withSystem(db, "auth", (scope) =>
    insertSession(scope, hash(token), accountId)
  )
  return token
}

// The account of a live session, or null when the token is unknown, revoked,
// idle past the idle limit or older than the absolute limit. A live session records
// the visit.
export async function resolveSession(
  db: Database,
  token: string,
  now = new Date()
) {
  return withSystem(db, "auth", async (scope) => {
    const id = hash(token)
    const session = await findLiveSession(scope, id)
    if (!session) return null
    const idle =
      now.getTime() - session.lastSeenAt.getTime() >
      parameters.sessionIdleDays * day
    const old =
      now.getTime() - session.createdAt.getTime() >
      parameters.sessionAbsoluteDays * day
    if (idle || old) {
      await revokeSession(scope, id, now)
      return null
    }
    await touchSession(scope, id, now)
    return { accountId: session.accountId }
  })
}

// Ends the session on this device.
export function endSession(db: Database, token: string) {
  return withSystem(db, "auth", (scope) =>
    revokeSession(scope, hash(token), new Date())
  )
}

// Ends every session of an account, for suspension and deletion.
export function revokeSessions(
  db: Database,
  accountId: string
) {
  return withSystem(db, "auth", (scope) =>
    revokeAccountSessions(scope, accountId, new Date())
  )
}
