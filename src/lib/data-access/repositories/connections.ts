import { eq } from "drizzle-orm"

import type { AccountScope } from "../context"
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
