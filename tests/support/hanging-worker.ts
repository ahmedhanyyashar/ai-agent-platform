import { createDatabase } from "@/lib/data-access"
import { openJobQueue } from "@/lib/jobs"
import { workRuns } from "@/worker/run-jobs"

// A worker process that takes a run and never finishes it, for a test to
// kill while it holds the run.
const { db } = createDatabase(
  process.env.DATABASE_URL ?? ""
)
const boss = await openJobQueue(db, { supervise: true })
await workRuns({
  boss,
  db,
  // one run per process: a process fetches no more than it holds
  runsPerFetch: 1,
  execute: () => new Promise(() => {}),
})
