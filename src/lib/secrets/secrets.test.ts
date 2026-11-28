import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterAll, describe, expect, it } from "vitest"

import { canaries } from "../../../tests/support/canaries"
import { open, seal } from "./envelope"
import {
  destroyCredential,
  openVault,
  readCredential,
  signRunToken,
  storeCredential,
  VaultAccessDenied,
  verifyRunToken,
} from "./index"

const dir = await mkdtemp(path.join(tmpdir(), "vault-"))
afterAll(() => rm(dir, { recursive: true, force: true }))

const vault = (identity: "connections" | "gateway") =>
  openVault({
    backend: "local",
    keyId: "k1",
    identity,
    dir,
  })

describe("envelope", () => {
  const kek = Buffer.alloc(32, 7)

  it("BR-19: opens only with its key and context", () => {
    const sealed = seal(
      canaries().token,
      kek,
      "k1",
      "conn-1"
    )
    expect(JSON.stringify(sealed)).not.toContain(
      canaries().token
    )
    expect(open(sealed, kek, "conn-1")).toBe(
      canaries().token
    )
    expect(() => open(sealed, kek, "conn-2")).toThrow()
    expect(() =>
      open(sealed, Buffer.alloc(32, 8), "conn-1")
    ).toThrow()
  })
})

describe("vault", () => {
  it("TH-22: a stored credential is readable only through the gateway identity", async () => {
    await storeCredential(
      vault("connections"),
      "conn-1",
      canaries().token
    )
    await expect(
      readCredential(vault("connections"), "conn-1")
    ).rejects.toBeInstanceOf(VaultAccessDenied)
    await expect(
      storeCredential(vault("gateway"), "conn-2", "x")
    ).rejects.toBeInstanceOf(VaultAccessDenied)
    expect(
      await readCredential(vault("gateway"), "conn-1")
    ).toBe(canaries().token)
  })

  it("FR-29: destroying a connection destroys its credential and key", async () => {
    await destroyCredential(vault("connections"), "conn-1")
    await expect(
      readCredential(vault("gateway"), "conn-1")
    ).rejects.toThrow()
    expect(
      await readdir(path.join(dir, "connections"))
    ).toEqual([])
  })

  it("refuses a name that leaves the vault directory", async () => {
    await expect(
      storeCredential(
        vault("connections"),
        "../escape",
        "x"
      )
    ).rejects.toThrow("invalid vault name")
  })
})

describe("run token", () => {
  const key = Buffer.alloc(32, 3)
  const claims = {
    runId: "r",
    accountId: "a",
    expiresAt: 2_000,
  }

  it("NFR-20: accepts its own token until it expires", () => {
    const token = signRunToken(key, claims)
    expect(verifyRunToken(key, token, 1_000)).toEqual({
      ok: true,
      claims,
    })
    expect(verifyRunToken(key, token, 2_000)).toEqual({
      ok: false,
      reason: "expired",
    })
  })

  it("NFR-20: refuses a changed, foreign or malformed token", () => {
    const token = signRunToken(key, claims)
    const [payload, signature] = token.split(".")
    const forged = Buffer.from(
      JSON.stringify({ ...claims, accountId: "b" })
    ).toString("base64url")
    expect(
      verifyRunToken(key, `${forged}.${signature}`, 0)
    ).toMatchObject({ reason: "signature" })
    expect(
      verifyRunToken(Buffer.alloc(32, 4), token, 0)
    ).toMatchObject({ reason: "signature" })
    expect(verifyRunToken(key, payload, 0)).toMatchObject({
      reason: "malformed",
    })
  })
})
