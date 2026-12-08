import {
  and,
  count,
  eq,
  gte,
  isNull,
  sql,
} from "drizzle-orm"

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

// A throwaway account for a visitor, with no identity attached.
// Demo creation is serialized, and refused when the address has made the
// hourly limit of demo accounts or the cap of live demo accounts is reached (a
// demo account lives for its configured lifetime).
export async function createDemoAccount(
  scope: SystemScope,
  input: {
    // null when the client address is unknown: not counted per address
    origin: string | null
    now: Date
    perAddressPerHour: number
    liveCap: number
    lifetimeHours: number
  }
): Promise<
  | { ok: true; accountId: string }
  | { ok: false; reason: "rate_limited" | "demo_full" }
> {
  await scope.tx.execute(
    sql`select pg_advisory_xact_lock(hashtext('demo-accounts'))`
  )
  const hourAgo = new Date(input.now.getTime() - 3_600_000)
  const liveSince = new Date(
    input.now.getTime() - input.lifetimeHours * 3_600_000
  )
  if (input.origin) {
    const [recent] = await scope.tx
      .select({ n: count() })
      .from(accounts)
      .where(
        and(
          eq(accounts.demo, true),
          eq(accounts.demoOrigin, input.origin),
          gte(accounts.createdAt, hourAgo)
        )
      )
    if (recent.n >= input.perAddressPerHour) {
      return { ok: false, reason: "rate_limited" }
    }
  }
  const [live] = await scope.tx
    .select({ n: count() })
    .from(accounts)
    .where(
      and(
        eq(accounts.demo, true),
        gte(accounts.createdAt, liveSince)
      )
    )
  if (live.n >= input.liveCap) {
    return { ok: false, reason: "demo_full" }
  }
  const [account] = await scope.tx
    .insert(accounts)
    .values({
      demo: true,
      demoOrigin: input.origin,
      plan: "demo",
    })
    .returning({ id: accounts.id })
  return { ok: true, accountId: account.id }
}

export async function accountSuspended(
  scope: SystemScope,
  accountId: string
) {
  const [row] = await scope.tx
    .select({ at: accounts.suspendedAt })
    .from(accounts)
    .where(eq(accounts.id, accountId))
  return Boolean(row?.at)
}

// Counts one sign-in request against `key` in a fixed window that
// starts at its first request and restarts once it has passed. Returns the
// count in the window and when the window ends.
export async function takeSignInRequest(
  scope: SystemScope,
  key: string,
  windowSeconds: number,
  now: Date
) {
  const windowStart = new Date(
    now.getTime() - windowSeconds * 1000
  )
  const result = await scope.tx.execute<{
    count: number
    window_started_at: Date | string
  }>(sql`
    insert into sign_in_limits (key, count, window_started_at)
    values (${key}, 1, ${now})
    on conflict (key) do update set
      count = case
        when sign_in_limits.window_started_at <= ${windowStart} then 1
        else sign_in_limits.count + 1
      end,
      window_started_at = case
        when sign_in_limits.window_started_at <= ${windowStart} then ${now}
        else sign_in_limits.window_started_at
      end
    returning count, window_started_at`)
  const row = result.rows[0]
  return {
    count: row.count,
    endsAt: new Date(
      new Date(row.window_started_at).getTime() +
        windowSeconds * 1000
    ),
  }
}
