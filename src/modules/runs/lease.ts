import { parameters } from "@/lib/config"
import {
  claimQueuedRun,
  extendLease,
  type Database,
} from "@/lib/data-access"

export const leaseSeconds =
  parameters.runTimeLimitMinutes * 60

export function claimRun(db: Database, workerId: string) {
  return claimQueuedRun(db, workerId, leaseSeconds)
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
    void extendLease(db, runId, workerId, leaseSeconds)
  }, everyMs)
  return () => clearInterval(timer)
}
