import {
  finishRun,
  withSystem,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import {
  recordMetric,
  withCorrelation,
  type Logger,
} from "@/lib/telemetry"
import {
  executeRun,
  type GatewayClient,
} from "@/modules/runtime"

import { journalFor } from "./events"
import { holdLease } from "./lease"

// Runs a claimed run to its end and records the outcome. Every log entry
// of the run carries its id and account.
export function executeClaimedRun(
  db: Database,
  run: RunRow,
  deps: {
    workerId: string
    gateway: GatewayClient
    log: Logger
  }
) {
  const { log } = deps
  return withCorrelation(
    {
      runId: run.id,
      accountId: run.accountId,
      workerId: deps.workerId,
    },
    async () => {
      log.info("run started")
      const stop = holdLease(db, run.id, deps.workerId)
      try {
        const result = await executeRun(run, {
          gateway: deps.gateway,
          log,
          journal: journalFor(db, run),
        })
        const finished = await withSystem(
          db,
          "worker",
          (scope) =>
            finishRun(
              scope,
              run.id,
              result.ok
                ? { status: "completed" }
                : {
                    status: "failed",
                    reason: result.reason,
                  }
            )
        )
        log.info("run finished", {
          status: finished?.status,
          reason: finished?.failureReason,
          explanation: finished?.failureExplanation,
        })
        recordMetric("runs.finished", 1, {
          status: finished?.status ?? "unchanged",
          reason: finished?.failureReason ?? "none",
        })
        return finished
      } finally {
        stop()
      }
    }
  )
}
