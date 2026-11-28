import {
  createRun,
  withAccount,
  type Database,
} from "@/lib/data-access"

// Until skills exist, every run may perform the no-op action only.
const skeletonSnapshot = ["fake.noop"]

// Null when the agent is not the account's.
export function requestRun(
  db: Database,
  accountId: string,
  agentId: string
) {
  return withAccount(db, accountId, (scope) =>
    createRun(scope, agentId, skeletonSnapshot)
  )
}
