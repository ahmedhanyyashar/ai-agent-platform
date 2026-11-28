import { and, eq } from "drizzle-orm"

import type { Executor } from "../client"
import { agents } from "../tables"

export async function getAgent(
  db: Executor,
  accountId: string,
  id: string
) {
  const [row] = await db
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.accountId, accountId),
        eq(agents.id, id)
      )
    )
  return row ?? null
}
