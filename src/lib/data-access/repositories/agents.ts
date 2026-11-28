import { and, eq } from "drizzle-orm"

import type { AccountScope } from "../context"
import { agents } from "../tables"

export async function ensureAgent(
  scope: AccountScope,
  input: { id: string; name: string }
) {
  await scope.tx
    .insert(agents)
    .values({ ...input, accountId: scope.accountId })
    .onConflictDoNothing()
}

export async function getAgent(
  scope: AccountScope,
  id: string
) {
  const [row] = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.accountId, scope.accountId),
        eq(agents.id, id)
      )
    )
  return row ?? null
}

// The account's first agent, created when it has none. The agent module
// replaces this with the account's own agents.
export async function ensureFirstAgent(
  scope: AccountScope,
  name: string
) {
  const [existing] = await scope.tx
    .select()
    .from(agents)
    .where(eq(agents.accountId, scope.accountId))
    .limit(1)
  if (existing) return existing
  const [created] = await scope.tx
    .insert(agents)
    .values({ accountId: scope.accountId, name })
    .returning()
  return created
}
