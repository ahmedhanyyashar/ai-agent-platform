import { and, asc, desc, eq } from "drizzle-orm"

import type { AccountScope } from "../context"
import { agents, agentVersions } from "../tables"

export type AgentConfiguration = {
  name: string
  image: string | null
  description: string
  objective: string
  instructions: string
  outputFormat: string
  skills: { app: string; actions: string[] }[]
  schedule: string
}

// Writes the next configuration version and points the agent at it. The
// agent row is locked first, so two saves cannot take the same number.
// Null when the agent is not the account's.
export async function saveAgentVersion(
  scope: AccountScope,
  agentId: string | null,
  config: AgentConfiguration
) {
  let id = agentId
  if (id === null) {
    const [created] = await scope.tx
      .insert(agents)
      .values({
        accountId: scope.accountId,
        name: config.name,
      })
      .returning({ id: agents.id })
    id = created.id
  }
  const [agent] = await scope.tx
    .select()
    .from(agents)
    .where(
      and(
        eq(agents.id, id),
        eq(agents.accountId, scope.accountId)
      )
    )
    .for("update")
  if (!agent) return null
  const version = agent.currentVersion + 1
  await scope.tx.insert(agentVersions).values({
    ...config,
    accountId: scope.accountId,
    agentId: id,
    version,
  })
  await scope.tx
    .update(agents)
    .set({
      name: config.name,
      image: config.image,
      currentVersion: version,
    })
    .where(eq(agents.id, id))
  return { id, version }
}

export async function listAgentRows(scope: AccountScope) {
  return scope.tx
    .select()
    .from(agents)
    .where(eq(agents.accountId, scope.accountId))
    .orderBy(desc(agents.createdAt))
}

export async function listAgentVersions(
  scope: AccountScope,
  agentId: string
) {
  return scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.accountId, scope.accountId),
        eq(agentVersions.agentId, agentId)
      )
    )
    .orderBy(asc(agentVersions.version))
}

export async function getAgentVersion(
  scope: AccountScope,
  agentId: string,
  version: number
) {
  const [row] = await scope.tx
    .select()
    .from(agentVersions)
    .where(
      and(
        eq(agentVersions.accountId, scope.accountId),
        eq(agentVersions.agentId, agentId),
        eq(agentVersions.version, version)
      )
    )
  return row ?? null
}
