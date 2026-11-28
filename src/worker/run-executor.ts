import type { Database, RunRow } from "@/lib/data-access"
import { executeClaimedRun } from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

export function createRunExecutor(deps: {
  db: Database
  gatewayUrl: string
  workerId: string
}) {
  const gateway = createGatewayClient(deps.gatewayUrl)
  return (run: RunRow) =>
    executeClaimedRun(deps.db, run, {
      workerId: deps.workerId,
      gateway,
    })
}
