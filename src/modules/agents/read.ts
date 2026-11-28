import {
  getAgentVersion,
  listAgentRows,
  listAgentVersions,
  withAccount,
  type Database,
} from "@/lib/data-access"

// FR-19: the account's agents, newest first.
export function listAgents(
  db: Database,
  accountId: string
) {
  return withAccount(db, accountId, async (scope) =>
    (await listAgentRows(scope)).map((agent) => ({
      id: agent.id,
      name: agent.name,
      image: agent.image,
      status: agent.status,
      version: agent.currentVersion,
    }))
  )
}

// The agent with its current configuration; null when it is not the
// account's.
export function getAgent(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, async (scope) => {
    const agent = (await listAgentRows(scope)).find(
      (row) => row.id === agentId
    )
    if (!agent) return null
    return {
      id: agent.id,
      status: agent.status,
      version: agent.currentVersion,
      configuration: await getAgentVersion(
        scope,
        agent.id,
        agent.currentVersion
      ),
    }
  })
}

// FR-20: every version, oldest first, each unchanged since it was saved.
export function versionsOf(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, (scope) =>
    listAgentVersions(scope, agentId)
  )
}
