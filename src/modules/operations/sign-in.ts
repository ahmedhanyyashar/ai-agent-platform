import { createHash, randomBytes } from "node:crypto"

import { parameters } from "@/lib/config"
import {
  deleteOperatorSession,
  findOperatorSession,
  insertOperatorSession,
  withSystem,
  type Database,
} from "@/lib/data-access"
import type {
  Checks,
  IdentityProvider,
} from "@/modules/account"

const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex")

export type OperatorSignInResult =
  | { ok: true; operator: string; token: string }
  | { ok: false; reason: "failed" | "not_allowed" }

// FR-95, D-32: an operator signs in through the same providers; only a
// verified identity on the operator list gets a session.
export async function completeOperatorSignIn(input: {
  db: Database
  provider: IdentityProvider
  callbackUrl: URL
  checks: Checks
  operators: string[]
}): Promise<OperatorSignInResult> {
  let profile
  try {
    profile = await input.provider.complete(
      input.callbackUrl,
      input.checks
    )
  } catch {
    return { ok: false, reason: "failed" }
  }
  const operator =
    profile.emailVerified && profile.email
      ? `${input.provider.id}:${profile.email.toLowerCase()}`
      : null
  if (!operator || !input.operators.includes(operator)) {
    return { ok: false, reason: "not_allowed" }
  }
  return {
    ok: true,
    operator,
    token: await createOperatorSession(input.db, operator),
  }
}

// The token for the browser's cookie; only its hash is stored.
export async function createOperatorSession(
  db: Database,
  operator: string
) {
  const token = randomBytes(32).toString("base64url")
  await withSystem(db, "operator", (scope) =>
    insertOperatorSession(scope, hash(token), operator)
  )
  return token
}

// FR-95: the operator of a live session, null when the token is unknown or
// older than P-21 hours.
export async function resolveOperator(
  db: Database,
  token: string,
  now = new Date()
) {
  return withSystem(db, "operator", async (scope) => {
    const session = await findOperatorSession(
      scope,
      hash(token)
    )
    if (!session) return null
    const age = now.getTime() - session.createdAt.getTime()
    if (age > parameters.operatorSessionHours * 3_600_000) {
      await deleteOperatorSession(scope, session.id)
      return null
    }
    return session.operator
  })
}

export function endOperatorSession(
  db: Database,
  token: string
) {
  return withSystem(db, "operator", (scope) =>
    deleteOperatorSession(scope, hash(token))
  )
}
