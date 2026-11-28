import type { Database, RunRow } from "@/lib/data-access"
import type { Logger } from "@/lib/telemetry"
import type { ReasoningProvider } from "@/modules/model-gateway"
import { executeClaimedRun } from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

export function createRunExecutor(deps: {
  db: Database
  gatewayUrl: string
  workerCredential: string
  provider?: ReasoningProvider
  workerId: string
  log: Logger
}) {
  const gateway = createGatewayClient(
    deps.gatewayUrl,
    deps.workerCredential
  )
  return (run: RunRow) =>
    executeClaimedRun(deps.db, run, {
      workerId: deps.workerId,
      gateway,
      log: deps.log,
      provider: deps.provider,
    })
}
