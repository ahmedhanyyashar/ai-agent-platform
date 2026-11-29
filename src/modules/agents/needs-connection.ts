import { isSampleApp } from "@/lib/contracts"
import {
  getAgentVersion,
  listConnections,
  listDisabledApps,
  type AccountScope,
} from "@/lib/data-access"

// The apps the agent's skills need that have no connected connection, or
// that an operator disabled (BR-4, FR-76). The skeleton agent, version 0, has no skills.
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
  // FR-76: a disabled app's connections are not valid for runs
  const disabled = new Set(
    (await listDisabledApps(scope)).map((d) => d.app)
  )
  const connected = new Set(
    (await listConnections(scope))
      .filter(
        (c) =>
          c.status === "connected" && !disabled.has(c.app)
      )
      .map((c) => c.app)
  )
  return [...needed].filter((app) => !connected.has(app))
}
