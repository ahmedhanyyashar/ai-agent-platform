import { setTimeout as sleep } from "node:timers/promises"

import type { Database } from "@/lib/data-access"
import { reconcile, tick } from "@/modules/runs"

const day = 24 * 3_600_000

// Answers due schedules and completes account deletions every `everyMs` and reconciles once a day (NFR-5).
export async function schedulerLoop(opts: {
  db: Database
  signal: AbortSignal
  everyMs?: number
  // removes accounts whose deletion was requested (BR-24)
  purge?: () => Promise<unknown>
  onError?: (error: unknown) => void
  onGaps?: (gaps: unknown[]) => void
}) {
  const { db, signal, everyMs = 15_000 } = opts
  let reconciled = 0
  while (!signal.aborted) {
    try {
      await tick(db)
      await opts.purge?.()
      if (Date.now() - reconciled >= day) {
        reconciled = Date.now()
        const { gaps } = await reconcile(db)
        if (gaps.length > 0) opts.onGaps?.(gaps)
      }
    } catch (error) {
      opts.onError?.(error)
    }
    await sleep(everyMs, undefined, { signal }).catch(
      () => {}
    )
  }
}
