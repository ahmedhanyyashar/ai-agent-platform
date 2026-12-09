import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto"

import { afterEach, describe, expect, it, vi } from "vitest"

import { canaries } from "../../../tests/support/canaries"
import {
  openVault,
  VaultAccessDenied,
  VaultEntryNotFound,
  VaultProviderFailure,
  type ProviderClient,
} from "./index"

const wrapKey = randomBytes(32)

// A provider in memory: secrets hold versions, and the key service wraps
// with its own key and the context.
function fakeProvider(failWith?: Error) {
  const secrets = new Map<string, Buffer[]>()
  const client: ProviderClient = {
    async createSecret(id) {
      if (failWith) throw failWith
      if (!secrets.has(id)) secrets.set(id, [])
    },
    async addVersion(id, data) {
      secrets.get(id)?.push(data)
    },
    async readVersion(id, version) {
      const versions = secrets.get(id)
      if (!versions) return null
      return (
        (version === "latest"
          ? versions.at(-1)
          : versions[version - 1]) ?? null
      )
    },
    async deleteSecret(id) {
      secrets.delete(id)
    },
    async wrap(key, context) {
      const iv = randomBytes(12)
      const cipher = createCipheriv(
        "aes-256-gcm",
        wrapKey,
        iv
      )
      cipher.setAAD(Buffer.from(context))
      const body = Buffer.concat([
        cipher.update(key),
        cipher.final(),
      ])
      return Buffer.concat([iv, cipher.getAuthTag(), body])
    },
    async unwrap(wrapped, context) {
      const decipher = createDecipheriv(
        "aes-256-gcm",
        wrapKey,
        wrapped.subarray(0, 12)
      )
      decipher.setAAD(Buffer.from(context))
      decipher.setAuthTag(wrapped.subarray(12, 28))
      return Buffer.concat([
        decipher.update(wrapped.subarray(28)),
        decipher.final(),
      ])
    },
  }
  return { client, secrets }
}

const vault = (
  client: ProviderClient,
  identity: "connections" | "gateway" | "worker"
) =>
  openVault({
    backend: "provider",
    keyId: "k1",
    identity,
    client,
  })

afterEach(() => vi.unstubAllEnvs())

function stubSettings() {
  vi.stubEnv("VAULT_PROJECT_ID", "project-1")
  vi.stubEnv("VAULT_REGION", "europe-west1")
  vi.stubEnv("VAULT_ENVIRONMENT", "staging")
  vi.stubEnv(
    "VAULT_CREDENTIAL_PREFIX",
    "staging-credential-"
  )
}

describe("provider vault", () => {
  it("stores an envelope under the credential prefix and never the value", async () => {
    stubSettings()
    const { client, secrets } = fakeProvider()
    await vault(client, "connections").store(
      "conn-1",
      canaries().token
    )
    expect([...secrets.keys()]).toEqual([
      "staging-credential-conn-1",
    ])
    const stored = secrets.get("staging-credential-conn-1")!
    expect(stored[0].toString()).not.toContain(
      canaries().token
    )
    expect(
      await vault(client, "gateway").read("conn-1")
    ).toBe(canaries().token)
  })

  it("refuses an identity without the operation", async () => {
    stubSettings()
    const { client } = fakeProvider()
    await expect(
      vault(client, "connections").read("conn-1")
    ).rejects.toBeInstanceOf(VaultAccessDenied)
    await expect(
      vault(client, "gateway").store("conn-1", "x")
    ).rejects.toBeInstanceOf(VaultAccessDenied)
  })

  it("does not open an envelope moved to another connection", async () => {
    stubSettings()
    const { client, secrets } = fakeProvider()
    await vault(client, "connections").store("conn-1", "x")
    secrets.set("staging-credential-conn-2", [
      ...secrets.get("staging-credential-conn-1")!,
    ])
    await expect(
      vault(client, "gateway").read("conn-2")
    ).rejects.toBeInstanceOf(VaultProviderFailure)
  })

  it("destroys the entry and tolerates a second destroy", async () => {
    stubSettings()
    const { client, secrets } = fakeProvider()
    await vault(client, "connections").store("conn-1", "x")
    await vault(client, "connections").destroy("conn-1")
    await vault(client, "connections").destroy("conn-1")
    expect(secrets.size).toBe(0)
    await expect(
      vault(client, "gateway").read("conn-1")
    ).rejects.toBeInstanceOf(VaultEntryNotFound)
  })

  it("creates a key on first use and returns the same key after", async () => {
    stubSettings()
    const { client, secrets } = fakeProvider()
    const first = await vault(client, "gateway").key(
      "run-1"
    )
    expect(first).toHaveLength(32)
    expect(
      await vault(client, "worker").key("run-1")
    ).toEqual(first)
    expect([...secrets.keys()]).toEqual([
      "staging-credential-key-run-1",
    ])
  })

  it("gives two interleaved first uses the same key", async () => {
    stubSettings()
    const { client, secrets } = fakeProvider()
    const [first, second] = await Promise.all([
      vault(client, "gateway").key("run-1"),
      vault(client, "worker").key("run-1"),
    ])
    expect(
      secrets.get("staging-credential-key-run-1")
    ).toHaveLength(2)
    expect(first).toEqual(second)
    expect(
      await vault(client, "gateway").key("run-1")
    ).toEqual(first)
  })

  it("reads the newest value of a credential stored again", async () => {
    stubSettings()
    const { client } = fakeProvider()
    await vault(client, "connections").store(
      "conn-1",
      "old"
    )
    await vault(client, "connections").store(
      "conn-1",
      "new"
    )
    expect(
      await vault(client, "gateway").read("conn-1")
    ).toBe("new")
  })

  it("refuses a name that is not a plain name", async () => {
    stubSettings()
    const { client } = fakeProvider()
    await expect(
      vault(client, "connections").store("../escape", "x")
    ).rejects.toThrow("invalid vault name")
  })

  it("reports a provider failure without its message or the value", async () => {
    stubSettings()
    const { client } = fakeProvider(
      new Error(`denied for ${canaries().token}`)
    )
    const failure = await vault(client, "connections")
      .store("conn-1", canaries().token)
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(VaultProviderFailure)
    expect(
      String((failure as Error).message)
    ).not.toContain(canaries().token)
  })

  it("needs its settings in the environment", () => {
    const { client } = fakeProvider()
    expect(() => vault(client, "gateway")).toThrow(
      "VAULT_PROJECT_ID is required"
    )
  })
})
