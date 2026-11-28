import { and, eq } from "drizzle-orm"

import type { AccountScope, SystemScope } from "../context"
import { connections } from "../tables"
import { notifyConnectionLost } from "./notifications"

export function listConnections(scope: AccountScope) {
  return scope.tx
    .select()
    .from(connections)
    .where(eq(connections.accountId, scope.accountId))
}

// A new connection, or the existing one for the app brought back to
// connected with the permissions just granted.
export async function recordConnection(
  scope: AccountScope,
  input: { app: string; permissions: string[] }
) {
  const [row] = await scope.tx
    .insert(connections)
    .values({ ...input, accountId: scope.accountId })
    .onConflictDoUpdate({
      target: [connections.accountId, connections.app],
      set: {
        permissions: input.permissions,
        status: "connected",
        connectedAt: new Date(),
      },
    })
    .returning()
  return row
}

// The gateway's lookup of the account's connection to an app, to decide
// whether a credential exists to read and whether it may be used.
export async function getConnectionForGateway(
  scope: SystemScope,
  accountId: string,
  app: string
) {
  const [row] = await scope.tx
    .select()
    .from(connections)
    .where(
      and(
        eq(connections.accountId, accountId),
        eq(connections.app, app)
      )
    )
  return row ?? null
}

// FR-29: removes the account's connection to an app; the id it had, or null
// when there was none.
export async function deleteConnection(
  scope: AccountScope,
  app: string
) {
  const [row] = await scope.tx
    .delete(connections)
    .where(
      and(
        eq(connections.accountId, scope.accountId),
        eq(connections.app, app)
      )
    )
    .returning({ id: connections.id })
  return row?.id ?? null
}

export async function setConnectionStatus(
  scope: AccountScope,
  app: string,
  status: "disconnecting"
) {
  await scope.tx
    .update(connections)
    .set({ status })
    .where(
      and(
        eq(connections.accountId, scope.accountId),
        eq(connections.app, app)
      )
    )
}

// FR-86: the app rejected the credential, so the connection is expired and
// dependent agents need a connection again (BR-12).
export async function expireConnection(
  scope: SystemScope,
  accountId: string,
  app: string
) {
  const rows = await scope.tx
    .update(connections)
    .set({ status: "expired" })
    .where(
      and(
        eq(connections.accountId, accountId),
        eq(connections.app, app),
        eq(connections.status, "connected")
      )
    )
    .returning({ id: connections.id })
  if (rows.length > 0)
    await notifyConnectionLost(scope, accountId, app)
}
