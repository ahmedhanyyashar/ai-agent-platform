import {
  deleteAgentData,
  setAgentStatus,
  withAccount,
  type Database,
} from "@/lib/data-access"

// FR-22, FR-23, FR-24: false when the agent is not the account's.
export const pauseAgent = (
  db: Database,
  accountId: string,
  agentId: string,
  now = new Date()
) =>
  withAccount(db, accountId, (scope) =>
    setAgentStatus(scope, agentId, "paused", now)
  )

export const resumeAgent = (
  db: Database,
  accountId: string,
  agentId: string,
  now = new Date()
) =>
  withAccount(db, accountId, (scope) =>
    setAgentStatus(scope, agentId, "active", now)
  )

export const deleteAgent = (
  db: Database,
  accountId: string,
  agentId: string
) =>
  withAccount(db, accountId, (scope) =>
    deleteAgentData(scope, agentId)
  )
