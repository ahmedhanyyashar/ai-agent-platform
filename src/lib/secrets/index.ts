import { createHmac, timingSafeEqual } from "node:crypto"

import { createLocalVault } from "./local"
import type { Vault, VaultIdentity } from "./vault"

export * from "./vault"

// The local vault serves development; any other backend is the adapter of
// the deployment provider.
export function openVault(opts: {
  backend: "local" | "provider"
  keyId: string
  identity: VaultIdentity
  dir?: string
}): Vault {
  if (opts.backend === "provider") {
    throw new Error(
      "no provider vault adapter is installed"
    )
  }
  return createLocalVault({
    dir: opts.dir ?? ".vault",
    keyId: opts.keyId,
    identity: opts.identity,
  })
}

export const storeCredential = (
  vault: Vault,
  connectionId: string,
  secret: string
) => vault.store(connectionId, secret)

export const readCredential = (
  vault: Vault,
  connectionId: string
) => vault.read(connectionId)

export const destroyCredential = (
  vault: Vault,
  connectionId: string
) => vault.destroy(connectionId)

// A run token names the run and its account and expires with the run's time limit.
export type RunTokenClaims = {
  runId: string
  accountId: string
  expiresAt: number
}

export type RunTokenCheck =
  | { ok: true; claims: RunTokenClaims }
  | {
      ok: false
      reason: "malformed" | "signature" | "expired"
    }

const sign = (key: Buffer, payload: string) =>
  createHmac("sha256", key)
    .update(payload)
    .digest("base64url")

export function signRunToken(
  key: Buffer,
  claims: RunTokenClaims
) {
  const payload = Buffer.from(
    JSON.stringify(claims)
  ).toString("base64url")
  return `${payload}.${sign(key, payload)}`
}

export function verifyRunToken(
  key: Buffer,
  token: string,
  now = Date.now()
): RunTokenCheck {
  const [payload, signature, extra] = token.split(".")
  if (!payload || !signature || extra !== undefined) {
    return { ok: false, reason: "malformed" }
  }
  const expected = Buffer.from(sign(key, payload))
  const given = Buffer.from(signature)
  if (
    expected.length !== given.length ||
    !timingSafeEqual(expected, given)
  ) {
    return { ok: false, reason: "signature" }
  }
  const claims = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf8")
  ) as RunTokenClaims
  if (claims.expiresAt <= now) {
    return { ok: false, reason: "expired" }
  }
  return { ok: true, claims }
}
