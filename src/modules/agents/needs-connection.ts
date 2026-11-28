import { isSampleApp } from "@/lib/contracts"
import {
  getAgentVersion,
  listConnections,
  type AccountScope,
} from "@/lib/data-access"

// The apps the agent's skills need that have no connected connection
// (BR-4). The skeleton agent, version 0, has no skills.
export async function missingApps(
  scope: AccountScope,
  agentId: string,
  version: number
) {
  const config = await getAgentVersion(
    scope,
    agentId,
    version
  )
  // sample apps need no connection (D-33)
  const needed = new Set(
    (config?.skills ?? [])
      .map((skill) => skill.app)
      .filter((app) => !isSampleApp(app))
  )
  if (needed.size === 0) return []
  const connected = new Set(
    (await listConnections(scope))
      .filter((c) => c.status === "connected")
      .map((c) => c.app)
  )
  return [...needed].filter((app) => !connected.has(app))
}
