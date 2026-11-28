import {
  signRunToken,
  verifyRunToken,
  type RunTokenCheck,
} from "@/lib/secrets"

export type TokenAuthority = {
  issue(claims: {
    runId: string
    accountId: string
    expiresAt: number
  }): string
  verify(token: string): RunTokenCheck
}

// Run tokens are signed with the key only the gateway identity can read
// (AD-5, AD-21).
export function tokenAuthority(
  key: Buffer,
  now: () => number = Date.now
): TokenAuthority {
  return {
    issue: (claims) => signRunToken(key, claims),
    verify: (token) => verifyRunToken(key, token, now()),
  }
}
