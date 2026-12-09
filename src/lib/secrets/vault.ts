// What each identity may do: the connection module hands a
// credential over and destroys it; the gateway alone reads it and holds the
// run token key.
export type VaultIdentity =
  "connections" | "gateway" | "worker"

export const permissions = {
  connections: ["store", "destroy"],
  gateway: ["read", "key"],
  // the worker reads only the credential it presents to the gateway and
  // destroys credentials in the account deletion pipeline
  worker: ["key", "destroy"],
} as const satisfies Record<
  VaultIdentity,
  readonly string[]
>

export type VaultOperation =
  (typeof permissions)[VaultIdentity][number]

export class VaultAccessDenied extends Error {
  constructor(
    identity: VaultIdentity,
    operation: VaultOperation
  ) {
    super(`the ${identity} identity may not ${operation}`)
  }
}

export function assertAllowed(
  identity: VaultIdentity,
  operation: VaultOperation
) {
  const allowed: readonly VaultOperation[] =
    permissions[identity]
  if (!allowed.includes(operation)) {
    throw new VaultAccessDenied(identity, operation)
  }
}

const safeName = /^[\w-]{1,100}$/

// A connection or key name is part of a path or a secret name.
export function name(value: string) {
  if (!safeName.test(value)) {
    throw new Error("invalid vault name")
  }
  return value
}

export type Vault = {
  readonly identity: VaultIdentity
  store(connectionId: string, secret: string): Promise<void>
  read(connectionId: string): Promise<string>
  // Destroying the entry destroys its data key with it.
  destroy(connectionId: string): Promise<void>
  // A named symmetric key, created on first use.
  key(keyId: string): Promise<Buffer>
}
