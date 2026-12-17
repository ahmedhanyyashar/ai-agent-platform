import { setTimeout as sleep } from "node:timers/promises"

import type { Database } from "@/lib/data-access"
import {
  purgeExpired,
  reconcile,
  tick,
} from "@/modules/runs"

const day = 24 * 3_600_000
const hour = 3_600_000

// Answers due schedules and completes account deletions every `everyMs` and reconciles once a day.
export async function schedulerLoop(opts: {
  db: Database
  signal: AbortSignal
  everyMs?: number
  // removes accounts whose deletion was requested
  purge?: () => Promise<unknown>
  // called once per outage, with the first error
  onError?: (error: unknown) => void
  onRecovered?: () => void
  onGaps?: (gaps: unknown[]) => void
  // the longest wait between attempts while the database fails
  maxBackoffMs?: number
  wait?: (
    ms: number,
    signal: AbortSignal
  ) => Promise<unknown>
}) {
  const {
    db,
    signal,
    everyMs = 15_000,
    maxBackoffMs = 120_000,
    wait = (ms, s) =>
      sleep(ms, undefined, { signal: s }).catch(() => {}),
  } = opts
  // consecutive failed passes: the wait doubles with each, and only the first is reported
  let failures = 0
  let reconciled = 0
  let purged = 0
  while (!signal.aborted) {
    try {
      await tick(db)
      await opts.purge?.()
      // retention: hourly, well inside the purge delay
      if (Date.now() - purged >= hour) {
        purged = Date.now()
        await purgeExpired(db)
      }
      if (Date.now() - reconciled >= day) {
        reconciled = Date.now()
        const { gaps } = await reconcile(db)
        if (gaps.length > 0) opts.onGaps?.(gaps)
      }
      if (failures > 0) opts.onRecovered?.()
      failures = 0
    } catch (error) {
      if (failures === 0) opts.onError?.(error)
      failures += 1
    }
    await wait(
      Math.min(
        everyMs * 2 ** Math.min(failures, 30),
        maxBackoffMs
      ),
      signal
    )
  }
}
