import { parseStoredSchedule } from "@/lib/contracts"
import {
  getAgentVersion,
  listAgentRows,
  listAgentVersions,
  listRuns,
  withAccount,
  type Database,
} from "@/lib/data-access"
import { describeSchedule } from "@/lib/schedule"

import { missingApps } from "./needs-connection"

// The account's agents, newest first.
export function listAgents(
  db: Database,
  accountId: string
) {
  // one query at a time: the scope is a single transaction connection
  return withAccount(db, accountId, async (scope) => {
    const agents = []
    for (const agent of await listAgentRows(scope)) {
      const configuration = await getAgentVersion(
        scope,
        agent.id,
        agent.currentVersion
      )
      const [lastRun] = await listRuns(scope, {
        agentId: agent.id,
        limit: 1,
      })
      agents.push({
        schedule: configuration
          ? describeSchedule(
              parseStoredSchedule(configuration.schedule)
            )
          : "Manual only",
        lastRunStatus: lastRun?.status ?? null,
        id: agent.id,
        name: agent.name,
        image: agent.image,
        status: agent.status,
        version: agent.currentVersion,
        needsConnection: await missingApps(
          scope,
          agent.id,
          agent.currentVersion
        ),
      })
    }
    return agents
  })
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
      needsConnection: await missingApps(
        scope,
        agent.id,
        agent.currentVersion
      ),
      configuration: await getAgentVersion(
        scope,
        agent.id,
        agent.currentVersion
      ),
    }
  })
}

// Every version, oldest first, each unchanged since it was saved.
export function versionsOf(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, (scope) =>
    listAgentVersions(scope, agentId)
  )
}

// The agents (id and name) that use each app, by app.
export function agentsByApp(
  db: Database,
  accountId: string
) {
  return withAccount(db, accountId, async (scope) => {
    const byApp: Record<
      string,
      { id: string; name: string }[]
    > = {}
    for (const agent of await listAgentRows(scope)) {
      const configuration = await getAgentVersion(
        scope,
        agent.id,
        agent.currentVersion
      )
      for (const skill of configuration?.skills ?? []) {
        ;(byApp[skill.app] ??= []).push({
          id: agent.id,
          name: agent.name,
        })
      }
    }
    return byApp
  })
}
