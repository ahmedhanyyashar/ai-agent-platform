import {
  createRun,
  withAccount,
  type Database,
} from "@/lib/data-access"

// Null when the agent is not the account's.
export function requestRun(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, (scope) =>
    createRun(scope, agentId)
  )
}
