import { randomBytes } from "node:crypto"

import { KeyManagementServiceClient } from "@google-cloud/kms"
import { SecretManagerServiceClient } from "@google-cloud/secret-manager"

import { decrypt, encrypt, type Envelope } from "./envelope"
import {
  assertAllowed,
  name,
  type Vault,
  type VaultIdentity,
} from "./vault"

// The deployment provider's services, as the vault uses them. A secret holds
// versions; a missing secret reads as null and deleting it twice is no error.
export type ProviderClient = {
  createSecret(secretId: string): Promise<void>
  addVersion(secretId: string, data: Buffer): Promise<void>
  readVersion(
    secretId: string,
    version: "latest" | number
  ): Promise<Buffer | null>
  deleteSecret(secretId: string): Promise<void>
  wrap(key: Buffer, context: string): Promise<Buffer>
  unwrap(wrapped: Buffer, context: string): Promise<Buffer>
}

export type ProviderSettings = {
  projectId: string
  region: string
  environment: string
  credentialPrefix: string
}

export class VaultEntryNotFound extends Error {
  constructor() {
    super("no vault entry")
  }
}

// The provider's own message is dropped: it may quote what was sent.
export class VaultProviderFailure extends Error {
  constructor(operation: string) {
    super(`the vault provider failed to ${operation}`)
  }
}

export function providerSettings(
  source: NodeJS.ProcessEnv
): ProviderSettings {
  const read = (key: string) => {
    const value = source[key]
    if (!value) {
      throw new Error(`${key} is required`)
    }
    return value
  }
  return {
    projectId: read("VAULT_PROJECT_ID"),
    region: read("VAULT_REGION"),
    environment: read("VAULT_ENVIRONMENT"),
    credentialPrefix: read("VAULT_CREDENTIAL_PREFIX"),
  }
}

const notFound = 5
const alreadyExists = 6

const code = (error: unknown) =>
  (error as { code?: number }).code

export function createGoogleClient(
  settings: ProviderSettings
): ProviderClient {
  const secrets = new SecretManagerServiceClient()
  const keys = new KeyManagementServiceClient()
  const parent = `projects/${settings.projectId}`
  const secretName = (id: string) =>
    `${parent}/secrets/${id}`
  const keyName = keys.cryptoKeyPath(
    settings.projectId,
    settings.region,
    `${settings.environment}-vault`,
    "envelope"
  )
  const bytes = (value: unknown) =>
    Buffer.from(value as Uint8Array | string)

  return {
    async createSecret(secretId) {
      try {
        await secrets.createSecret({
          parent,
          secretId,
          secret: { replication: { automatic: {} } },
        })
      } catch (error) {
        if (code(error) !== alreadyExists) throw error
      }
    },
    async addVersion(secretId, data) {
      await secrets.addSecretVersion({
        parent: secretName(secretId),
        payload: { data },
      })
    },
    async readVersion(secretId, version) {
      try {
        const [accessed] =
          await secrets.accessSecretVersion({
            name: `${secretName(secretId)}/versions/${version}`,
          })
        return bytes(accessed.payload?.data)
      } catch (error) {
        if (code(error) === notFound) return null
        throw error
      }
    },
    async deleteSecret(secretId) {
      try {
        await secrets.deleteSecret({
          name: secretName(secretId),
        })
      } catch (error) {
        if (code(error) !== notFound) throw error
      }
    },
    async wrap(key, context) {
      const [result] = await keys.encrypt({
        name: keyName,
        plaintext: key,
        additionalAuthenticatedData: Buffer.from(context),
      })
      return bytes(result.ciphertext)
    },
    async unwrap(wrapped, context) {
      const [result] = await keys.decrypt({
        name: keyName,
        ciphertext: wrapped,
        additionalAuthenticatedData: Buffer.from(context),
      })
      return bytes(result.plaintext)
    },
  }
}

// The deployed vault: each entry is a secret holding an envelope. A fresh
// data key encrypts the value and the provider's key management wraps the
// data key, so the value is never stored with the key that opens it.
export function createProviderVault(opts: {
  client: ProviderClient
  settings: Pick<ProviderSettings, "credentialPrefix">
  keyId: string
  identity: VaultIdentity
}): Vault {
  const { client, identity } = opts
  const keyId = name(opts.keyId)
  const prefix = opts.settings.credentialPrefix

  const entryId = (connectionId: string) =>
    `${prefix}${name(connectionId)}`
  const keyEntryId = (id: string) =>
    `${prefix}key-${name(id)}`

  async function put(
    secretId: string,
    secret: Buffer,
    context: string
  ) {
    const dataKey = randomBytes(32)
    const envelope: Envelope = {
      keyId,
      wrappedKey: (
        await client.wrap(dataKey, context)
      ).toString("base64"),
      data: encrypt(dataKey, secret, context),
    }
    await client.createSecret(secretId)
    await client.addVersion(
      secretId,
      Buffer.from(JSON.stringify(envelope))
    )
  }

  async function get(
    secretId: string,
    context: string,
    version: "latest" | number = "latest"
  ) {
    const stored = await client.readVersion(
      secretId,
      version
    )
    if (!stored) return null
    const envelope = JSON.parse(
      stored.toString("utf8")
    ) as Envelope
    const dataKey = await client.unwrap(
      Buffer.from(envelope.wrappedKey, "base64"),
      context
    )
    return decrypt(dataKey, envelope.data, context)
  }

  async function guarded<T>(
    operation: string,
    action: () => Promise<T>
  ) {
    try {
      return await action()
    } catch (error) {
      if (error instanceof VaultEntryNotFound) throw error
      throw new VaultProviderFailure(operation)
    }
  }

  return {
    identity,
    async store(connectionId, secret) {
      assertAllowed(identity, "store")
      const secretId = entryId(connectionId)
      await guarded("store a credential", () =>
        put(
          secretId,
          Buffer.from(secret, "utf8"),
          connectionId
        )
      )
    },
    async read(connectionId) {
      assertAllowed(identity, "read")
      const secretId = entryId(connectionId)
      const value = await guarded("read a credential", () =>
        get(secretId, connectionId)
      )
      if (!value) throw new VaultEntryNotFound()
      return value.toString("utf8")
    },
    async destroy(connectionId) {
      assertAllowed(identity, "destroy")
      const secretId = entryId(connectionId)
      await guarded("destroy a credential", () =>
        client.deleteSecret(secretId)
      )
    },
    async key(id) {
      assertAllowed(identity, "key")
      const secretId = keyEntryId(id)
      return guarded("read a key", async () => {
        const existing = await get(secretId, id, 1)
        if (existing) return existing
        await put(secretId, randomBytes(32), id)
        // Versions are numbered in order, so the first write is version 1
        // for every caller; a racing caller's version is never read.
        const stored = await get(secretId, id, 1)
        if (!stored) throw new VaultEntryNotFound()
        return stored
      })
    },
  }
}
