import { parameters } from "@/lib/config"
import type { ReasonCode } from "@/lib/contracts"
import {
  finishRun,
  getRunConfiguration,
  withSystem,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import {
  recordMetric,
  withCorrelation,
  type Logger,
} from "@/lib/telemetry"
import type { ReasoningProvider } from "@/modules/model-gateway"
import {
  executeRun,
  type GatewayClient,
  type RuntimeResult,
} from "@/modules/runtime"

import { journalFor } from "./events"
import { holdLease } from "./lease"

// Runs a claimed run to its end and records the outcome. A run still going
// when the time limit (P-1) passes is failed with timed_out (FR-45, BR-8).
// Every log entry of the run carries its id and account.
export function executeClaimedRun(
  db: Database,
  run: RunRow,
  deps: {
    workerId: string
    gateway: GatewayClient
    log: Logger
    provider?: ReasoningProvider
    timeLimitMs?: number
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
      let timer: NodeJS.Timeout | undefined
      try {
        const config = await withSystem(
          db,
          "worker",
          (scope) => getRunConfiguration(scope, run)
        )
        const timedOut = new Promise<RuntimeResult>(
          (resolve) => {
            timer = setTimeout(
              () =>
                resolve({
                  ok: false,
                  reason: "timed_out" as ReasonCode,
                }),
              deps.timeLimitMs ??
                parameters.runTimeLimitMinutes * 60_000
            )
          }
        )
        const result = await Promise.race([
          executeRun(run, {
            gateway: deps.gateway,
            log,
            journal: journalFor(db, run),
            config,
            model: deps.provider
              ? { db, provider: deps.provider }
              : undefined,
          }),
          timedOut,
        ])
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
        clearTimeout(timer)
        stop()
      }
    }
  )
}
