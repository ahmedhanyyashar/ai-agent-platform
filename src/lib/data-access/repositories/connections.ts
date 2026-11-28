import { and, eq } from "drizzle-orm"

import type { AccountScope, SystemScope } from "../context"
import { connections } from "../tables"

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
