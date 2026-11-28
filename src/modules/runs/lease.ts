import { parameters } from "@/lib/config"
import {
  claimQueuedRun,
  extendLease,
  withSystem,
  type Database,
} from "@/lib/data-access"

export const leaseSeconds =
  parameters.runTimeLimitMinutes * 60

export function claimRun(db: Database, workerId: string) {
  return withSystem(db, "worker", (scope) =>
    claimQueuedRun(scope, workerId, leaseSeconds)
  )
}

// Renews the lease while the run executes; returns the function that stops
// the renewal.
export function holdLease(
  db: Database,
  runId: string,
  workerId: string,
  everyMs = (leaseSeconds * 1000) / 3
) {
  const timer = setInterval(() => {
    void withSystem(db, "worker", (scope) =>
      extendLease(scope, runId, workerId, leaseSeconds)
    )
  }, everyMs)
  return () => clearInterval(timer)
}
