import { setTimeout as sleep } from "node:timers/promises"

import type { Database, RunRow } from "@/lib/data-access"
import { claimRun } from "@/modules/runs"

// Claims one run at a time and executes it; polls when the queue is empty.
export async function claimLoop(opts: {
  db: Database
  workerId: string
  execute: (run: RunRow) => Promise<unknown>
  signal: AbortSignal
  pollMs?: number
  onError?: (error: unknown) => void
}) {
  const {
    db,
    workerId,
    execute,
    signal,
    pollMs = 500,
  } = opts
  while (!signal.aborted) {
    try {
      const run = await claimRun(db, workerId)
      if (run) {
        await execute(run)
        continue
      }
    } catch (error) {
      opts.onError?.(error)
    }
    await sleep(pollMs, undefined, { signal }).catch(
      () => {}
    )
  }
}
