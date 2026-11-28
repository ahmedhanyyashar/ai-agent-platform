import {
  finishRun,
  withSystem,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import {
  executeRun,
  type GatewayClient,
} from "@/modules/runtime"

import { journalFor } from "./events"
import { holdLease } from "./lease"

// Runs a claimed run to its end and records the outcome.
export async function executeClaimedRun(
  db: Database,
  run: RunRow,
  deps: { workerId: string; gateway: GatewayClient }
) {
  const stop = holdLease(db, run.id, deps.workerId)
  try {
    const result = await executeRun(run, {
      gateway: deps.gateway,
      journal: journalFor(db, run),
    })
    return await withSystem(db, "worker", (scope) =>
      finishRun(
        scope,
        run.id,
        result.ok
          ? { status: "completed" }
          : { status: "failed", reason: result.reason }
      )
    )
  } finally {
    stop()
  }
}
