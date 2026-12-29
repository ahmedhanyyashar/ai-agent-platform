import type { LanguageModel } from "ai"

import type { Database, RunRow } from "@/lib/data-access"
import type { Logger } from "@/lib/telemetry"
import { executeClaimedRun } from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

export function createRunExecutor(deps: {
  db: Database
  gatewayUrl: string
  workerCredential: string
  model?: LanguageModel
  modelFor?: (id: string) => LanguageModel | undefined
  demoModel?: LanguageModel
  workerId: string
  log: Logger
}) {
  const gateway = createGatewayClient(
    deps.gatewayUrl,
    deps.workerCredential
  )
  return (run: RunRow, signal?: AbortSignal) =>
    executeClaimedRun(deps.db, run, {
      signal,
      workerId: deps.workerId,
      gateway,
      log: deps.log,
      model: deps.model,
      modelFor: deps.modelFor,
      demoModel: deps.demoModel,
    })
}
