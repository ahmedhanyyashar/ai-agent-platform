import { sql } from "drizzle-orm"

import type { Database, Executor } from "./client"

// Every access to the store runs inside one of two contexts. Inside a
// transaction the connection switches to a restricted role, so the row
// policies apply even though the pool connects as the owner:
//  - an account context sees and changes only that account's rows;
//  - a system context is an identity of a deployable (the worker) with the
//    grants and policies of that identity.
// Repositories take a context and nothing else, so a call cannot reach a
// row outside it.
export type AccountScope = {
  readonly kind: "account"
  readonly tx: Executor
  readonly accountId: string
}

// worker: claims and journals runs; auth: sign-in, which finds identities
// and sessions before any account is known; operator: the operator
// functions, which read account metadata and append audit records;
// purger: the deletion pipeline, which removes the rows of accounts whose
// deletion was requested; retention: the purge of data past its retention.
export type SystemIdentity =
  | "worker"
  | "auth"
  | "gateway"
  | "operator"
  | "purger"
  | "retention"

export type SystemScope = {
  readonly kind: "system"
  readonly tx: Executor
  readonly identity: SystemIdentity
}

const roles = {
  account: "platform_account",
  worker: "platform_worker",
  auth: "platform_auth",
  gateway: "platform_gateway",
  operator: "platform_operator",
  purger: "platform_purger",
  retention: "platform_retention",
} as const

export function withAccount<T>(
  db: Database,
  accountId: string,
  fn: (scope: AccountScope) => Promise<T>
) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local role ${sql.raw(roles.account)}`
    )
    await tx.execute(
      sql`select set_config('app.account_id', ${accountId}, true)`
    )
    return fn({ kind: "account", tx, accountId })
  })
}

export function withSystem<T>(
  db: Database,
  identity: SystemIdentity,
  fn: (scope: SystemScope) => Promise<T>
) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local role ${sql.raw(roles[identity])}`
    )
    return fn({ kind: "system", tx, identity })
  })
}
