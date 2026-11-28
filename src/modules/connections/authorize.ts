import { randomBytes } from "node:crypto"

import { isSampleApp } from "@/lib/contracts"
import {
  deleteConnection,
  listConnections,
  recordConnection,
  setConnectionStatus,
  withAccount,
  type Database,
} from "@/lib/data-access"
import type { Vault } from "@/lib/secrets"
import {
  permissionsFor,
  scopesFor,
  type Adapter,
} from "@/modules/adapters"

export type AuthorizationFlow = {
  app: string
  actions: string[]
  state: string
}

export type CatalogEntry = {
  adapter: Adapter
  available: boolean
}

export type AuthorizationFailure =
  | "unknown_app"
  | "unavailable"
  | "unknown_action"
  | "demo"
  | "denied"
  | "failed"

export const authorizationMessages: Record<
  AuthorizationFailure,
  string
> = {
  unknown_app: "That app is not in the catalog.",
  unavailable: "That app is not available right now.",
  unknown_action: "That action does not exist for the app.",
  demo: "Demo accounts use the sample apps and cannot connect real apps.",
  denied: "Access was denied, so nothing was connected.",
  failed:
    "The app could not be connected. Try again later.",
}

// FR-26: the address of the app's authorization, asking only for the scopes
// the actions need (BR-26). With no actions it asks for the read actions.
export function startAuthorization(input: {
  catalog: CatalogEntry[]
  app: string
  actions?: string[]
  redirectUri: string
}):
  | { ok: true; url: URL; flow: AuthorizationFlow }
  | { ok: false; reason: AuthorizationFailure } {
  const entry = input.catalog.find(
    (e) => e.adapter.app === input.app
  )
  if (!entry) return { ok: false, reason: "unknown_app" }
  const { adapter } = entry
  if (!entry.available || !adapter.authorization) {
    return { ok: false, reason: "unavailable" }
  }
  const actions = input.actions?.length
    ? input.actions
    : adapter.actions
        .filter((a) => a.kind === "read")
        .map((a) => a.id)
  let scopes: string[]
  try {
    scopes = scopesFor(adapter, actions)
  } catch {
    return { ok: false, reason: "unknown_action" }
  }
  const state = randomBytes(24).toString("base64url")
  return {
    ok: true,
    url: adapter.authorization.authorizeUrl({
      redirectUri: input.redirectUri,
      state,
      scopes,
    }),
    flow: { app: adapter.app, actions, state },
  }
}

// FR-82, FR-27: a granted approval creates the connection and hands the
// credential straight to the vault; a denial or failure creates nothing. If
// the vault refuses the credential the connection is not recorded either.
export async function completeAuthorization(input: {
  db: Database
  vault: Vault
  catalog: CatalogEntry[]
  accountId: string
  flow: AuthorizationFlow
  callbackUrl: URL
  redirectUri: string
  fetch?: typeof fetch
}): Promise<
  | { ok: true; app: string }
  | { ok: false; reason: AuthorizationFailure }
> {
  const { flow, callbackUrl } = input
  const adapter = input.catalog.find(
    (e) => e.adapter.app === flow.app
  )?.adapter
  if (!adapter?.authorization) {
    return { ok: false, reason: "unknown_app" }
  }
  if (
    callbackUrl.searchParams.get("state") !== flow.state
  ) {
    return { ok: false, reason: "failed" }
  }
  const code = callbackUrl.searchParams.get("code")
  if (callbackUrl.searchParams.has("error") || !code) {
    return { ok: false, reason: "denied" }
  }
  try {
    const { credential } =
      await adapter.authorization.exchange({
        code,
        redirectUri: input.redirectUri,
        fetch: input.fetch ?? fetch,
      })
    await withAccount(
      input.db,
      input.accountId,
      async (scope) => {
        const connection = await recordConnection(scope, {
          app: adapter.app,
          permissions: permissionsFor(
            adapter,
            flow.actions
          ),
        })
        await input.vault.store(connection.id, credential)
      }
    )
    return { ok: true, app: adapter.app }
  } catch {
    return { ok: false, reason: "failed" }
  }
}

// FR-25: every catalog app with its actions and the account's status.
export function listApps(
  db: Database,
  accountId: string,
  catalog: CatalogEntry[]
) {
  return withAccount(db, accountId, async (scope) => {
    const connections = await listConnections(scope)
    return catalog.map(({ adapter, available }) => {
      const connection = connections.find(
        (c) => c.app === adapter.app
      )
      return {
        app: adapter.app,
        name: adapter.name,
        available,
        actions: adapter.actions,
        // sample apps need no connection and always count as connected
        status: isSampleApp(adapter.app)
          ? ("connected" as const)
          : (connection?.status ??
            ("not_connected" as const)),
        sample: isSampleApp(adapter.app),
        permissions: connection?.permissions ?? [],
      }
    })
  })
}

// FR-29, FR-83, BR-19: disconnecting first withdraws the platform access
// at the app when the app supports it, by marking the connection
// disconnecting (which stops runs from using it) and asking the gateway to
// revoke; then it destroys the stored credential and removes the
// connection, so dependent agents need a connection again (BR-12). The
// credential goes first: if the vault fails the connection stays and the
// disconnect can be repeated. False when the account has no connection to
// the app.
export function disconnectApp(
  db: Database,
  vault: Vault,
  accountId: string,
  app: string,
  revoke?: () => Promise<boolean>
): Promise<{ revoked: boolean } | null> {
  return withAccount(db, accountId, async (scope) => {
    const connection = (await listConnections(scope)).find(
      (c) => c.app === app
    )
    if (!connection) return null
    let revoked = false
    if (revoke) {
      await setConnectionStatus(scope, app, "disconnecting")
      revoked = await revoke().catch(() => false)
    }
    await vault.destroy(connection.id)
    await deleteConnection(scope, app)
    return { revoked }
  })
}
