import {
  accountSuspended,
  createAccountWithIdentity,
  findIdentityAccount,
  getAccountTimezone,
  withAccount,
  withSystem,
  type Database,
} from "@/lib/data-access"

import { createSession } from "./sessions"

// What the platform learns about a person from the provider (IF-1).
export type Profile = {
  subject: string
  email: string | null
  emailVerified: boolean
}

export type Checks = {
  state: string
  nonce: string
  verifier: string
}

// One identity provider. The OpenID Connect implementation is in `oidc.ts`;
// tests use a fake.
export type IdentityProvider = {
  id: string
  name: string
  authorizationUrl(
    redirectUri: string,
    checks: Checks
  ): Promise<URL>
  complete(
    callbackUrl: URL,
    checks: Checks
  ): Promise<Profile>
}

export type SignInReason =
  | "cancelled"
  | "failed"
  | "provider_unavailable"
  | "not_allowed"
  | "suspended"

export const signInMessages: Record<SignInReason, string> =
  {
    cancelled: "Sign-in was cancelled. You can try again.",
    failed: "Sign-in did not complete. You can try again.",
    provider_unavailable:
      "The sign-in provider is not available right now. Try again later.",
    not_allowed:
      "This identity has no account yet. You can try the demo instead.",
    suspended:
      "This account is suspended, so you cannot sign in.",
  }

export type SignInResult =
  | { ok: true; accountId: string; token: string }
  | { ok: false; reason: SignInReason }

// A timezone name the platform can use, else UTC (FR-2).
export function validTimezone(name: string | null) {
  if (!name) return "UTC"
  try {
    new Intl.DateTimeFormat("en", { timeZone: name })
    return name
  } catch {
    return "UTC"
  }
}

// The account's time zone, in which every time is shown (FR-2).
export function accountTimezone(
  db: Database,
  accountId: string
) {
  return withAccount(db, accountId, async (scope) =>
    validTimezone(await getAccountTimezone(scope))
  )
}

// FR-90: only an identity on the allow-list gets an account, and only with a
// verified address, so an unverified claim cannot take another's place.
export async function completeSignIn(input: {
  db: Database
  provider: IdentityProvider
  callbackUrl: URL
  checks: Checks
  timezone: string
  allowed: string[]
}): Promise<SignInResult> {
  const { db, provider, callbackUrl, checks } = input
  if (callbackUrl.searchParams.has("error")) {
    return {
      ok: false,
      reason:
        callbackUrl.searchParams.get("error") ===
        "access_denied"
          ? "cancelled"
          : "failed",
    }
  }
  let profile: Profile
  try {
    profile = await provider.complete(callbackUrl, checks)
  } catch (error) {
    return {
      ok: false,
      reason:
        error instanceof TypeError
          ? "provider_unavailable"
          : "failed",
    }
  }
  const listed =
    profile.emailVerified &&
    profile.email !== null &&
    input.allowed.includes(
      `${provider.id}:${profile.email.toLowerCase()}`
    )
  if (!listed) return { ok: false, reason: "not_allowed" }
  const found = await withSystem(
    input.db,
    "auth",
    async (scope) => {
      const existing = await findIdentityAccount(
        scope,
        provider.id,
        profile.subject
      )
      if (existing) {
        // FR-8, BR-25: a suspended account does not sign in
        return {
          accountId: existing,
          suspended: await accountSuspended(
            scope,
            existing
          ),
        }
      }
      return {
        accountId: await createAccountWithIdentity(scope, {
          provider: provider.id,
          subject: profile.subject,
          email: profile.email,
          timezone: validTimezone(input.timezone),
        }),
        suspended: false,
      }
    }
  )
  if (found.suspended)
    return { ok: false, reason: "suspended" }
  const accountId = found.accountId
  return {
    ok: true,
    accountId,
    token: await createSession(db, accountId),
  }
}
