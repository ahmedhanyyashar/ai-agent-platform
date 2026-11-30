import type { PgBoss } from "pg-boss"

import type { Database, RunRow } from "@/lib/data-access"
import {
  deadRunQueue,
  runQueue,
  type RunJob,
} from "@/lib/jobs"
import { claimRun, failDeadRun } from "@/modules/runs"

// Executes the run of each job the queue hands this worker, with a heartbeat
// while it runs; a job that throws is retried once (P-9). A job that died for
// good reaches the dead-letter queue and its run ends failed.
export async function workRuns(opts: {
  boss: PgBoss
  db: Database
  execute: (run: RunRow) => Promise<unknown>
}) {
  const { boss, db } = opts
  await boss.work<RunJob>(runQueue, async ([job]) => {
    const run = await claimRun(db, job.data.runId)
    if (run) await opts.execute(run)
  })
  await boss.work<RunJob>(deadRunQueue, async ([job]) => {
    await failDeadRun(db, job.data.runId)
  })
}
