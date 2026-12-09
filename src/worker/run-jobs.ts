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
// is retried once. A job that died for good reaches the dead-letter queue and
// its run ends failed.
export async function workRuns(opts: {
  boss: PgBoss
  db: Database
  execute: (run: RunRow) => Promise<unknown>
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
          if (run) await opts.execute(run)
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
