import type { PgBoss } from "pg-boss"

import { parameters } from "@/lib/config"
import type { Database, RunRow } from "@/lib/data-access"
import {
  deadRunQueue,
  runQueue,
  type RunJob,
} from "@/lib/jobs"
import { claimRun, failDeadRun } from "@/modules/runs"

// Executes the runs of the jobs the queue hands this worker, up to
// `runsPerFetch` at once, with a heartbeat while they run; a job that throws
// is retried once. A run still held when its job's lease (the queue's active-time
// limit) ends is let go by this worker, so its loop is free to fetch the
// retry: the queue hands a job out again only after its earlier lease ended,
// so the retry takes the run over, and a run under a live lease is never
// fetched twice. A job that died for good reaches the dead-letter queue and
// its run ends failed.
export async function workRuns(opts: {
  boss: PgBoss
  db: Database
  // `signal` aborts when the job's lease ends: the attempt must stop then
  execute: (
    run: RunRow,
    signal: AbortSignal
  ) => Promise<unknown>
  // runs taken at once by this queue client
  runsPerFetch?: number
}) {
  const { boss, db } = opts
  await boss.work<RunJob>(
    runQueue,
    {
      batchSize:
        opts.runsPerFetch ?? parameters.workerRunsPerFetch,
      pollingIntervalSeconds: parameters.workerPollSeconds,
    },
    async (jobs) => {
      // The runs of one fetch go at once. A run that throws fails the fetch
      // after the others ended; on the retry an ended run is not claimed.
      const results = await Promise.allSettled(
        jobs.map(async (job) => {
          const run = await claimRun(db, job.data.runId)
          if (run)
            await holdFor(
              (signal) => opts.execute(run, signal),
              job.expireInSeconds * 1000
            )
        })
      )
      const failed = results.find(
        (r) => r.status === "rejected"
      )
      if (failed) throw failed.reason
    }
  )
  await boss.work<RunJob>(deadRunQueue, async ([job]) => {
    await failDeadRun(db, job.data.runId)
  })
}

// The work, or an error when it is still going as the lease ends; the
// work's signal is aborted then, so it stops instead of running on.
async function holdFor(
  start: (signal: AbortSignal) => Promise<unknown>,
  ms: number
) {
  let timer: NodeJS.Timeout | undefined
  const lease = new AbortController()
  try {
    await Promise.race([
      start(lease.signal),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          lease.abort()
          reject(new Error("run held past its lease"))
        }, ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
