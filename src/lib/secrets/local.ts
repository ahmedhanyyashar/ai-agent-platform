import { randomBytes } from "node:crypto"
import {
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises"
import path from "node:path"

import { open, seal, type Envelope } from "./envelope"
import {
  assertAllowed,
  type Vault,
  type VaultIdentity,
} from "./vault"

const safeName = /^[\w-]{1,100}$/

function name(value: string) {
  if (!safeName.test(value)) {
    throw new Error("invalid vault name")
  }
  return value
}

// The development vault: files under one directory that is never
// committed. The key encryption key is a file of its own; a deployed
// environment uses the provider's key management instead.
export function createLocalVault(opts: {
  dir: string
  keyId: string
  identity: VaultIdentity
}): Vault {
  const { dir, identity } = opts
  const keyId = name(opts.keyId)

  async function keyFile(file: string) {
    await mkdir(path.dirname(file), { recursive: true })
    try {
      return await readFile(file)
    } catch {
      const created = randomBytes(32)
      await writeFile(file, created, {
        mode: 0o600,
        flag: "wx",
      })
      return created
    }
  }

  const kek = () => keyFile(path.join(dir, "keks", keyId))
  const entry = (connectionId: string) =>
    path.join(
      dir,
      "connections",
      `${name(connectionId)}.json`
    )

  return {
    identity,
    async store(connectionId, secret) {
      assertAllowed(identity, "store")
      const file = entry(connectionId)
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(
        file,
        JSON.stringify(
          seal(secret, await kek(), keyId, connectionId)
        ),
        { mode: 0o600 }
      )
    },
    async read(connectionId) {
      assertAllowed(identity, "read")
      const envelope = JSON.parse(
        await readFile(entry(connectionId), "utf8")
      ) as Envelope
      return open(envelope, await kek(), connectionId)
    },
    async destroy(connectionId) {
      assertAllowed(identity, "destroy")
      await rm(entry(connectionId), { force: true })
    },
    async key(id) {
      assertAllowed(identity, "key")
      return keyFile(path.join(dir, "keys", name(id)))
    },
  }
}
