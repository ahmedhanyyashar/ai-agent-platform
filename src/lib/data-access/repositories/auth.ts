import { and, eq, isNull } from "drizzle-orm"

import type { SystemScope } from "../context"
import { accounts, identities, sessions } from "../tables"

export async function findIdentityAccount(
  scope: SystemScope,
  provider: string,
  subject: string
) {
  const [row] = await scope.tx
    .select({ accountId: identities.accountId })
    .from(identities)
    .where(
      and(
        eq(identities.provider, provider),
        eq(identities.subject, subject)
      )
    )
  return row?.accountId ?? null
}

export async function createAccountWithIdentity(
  scope: SystemScope,
  input: {
    provider: string
    subject: string
    email: string | null
    timezone: string
  }
) {
  const [account] = await scope.tx
    .insert(accounts)
    .values({ timezone: input.timezone })
    .returning({ id: accounts.id })
  await scope.tx.insert(identities).values({
    accountId: account.id,
    provider: input.provider,
    subject: input.subject,
    email: input.email,
  })
  return account.id
}

export async function insertSession(
  scope: SystemScope,
  id: string,
  accountId: string
) {
  await scope.tx.insert(sessions).values({ id, accountId })
}

export async function findLiveSession(
  scope: SystemScope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(sessions)
    .where(
      and(eq(sessions.id, id), isNull(sessions.revokedAt))
    )
  return row ?? null
}

export async function touchSession(
  scope: SystemScope,
  id: string,
  now: Date
) {
  await scope.tx
    .update(sessions)
    .set({ lastSeenAt: now })
    .where(eq(sessions.id, id))
}

export async function revokeSession(
  scope: SystemScope,
  id: string,
  now: Date
) {
  await scope.tx
    .update(sessions)
    .set({ revokedAt: now })
    .where(
      and(eq(sessions.id, id), isNull(sessions.revokedAt))
    )
}

export async function revokeAccountSessions(
  scope: SystemScope,
  accountId: string,
  now: Date
) {
  await scope.tx
    .update(sessions)
    .set({ revokedAt: now })
    .where(
      and(
        eq(sessions.accountId, accountId),
        isNull(sessions.revokedAt)
      )
    )
}
