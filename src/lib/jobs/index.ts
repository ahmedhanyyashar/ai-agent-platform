import { sql } from "drizzle-orm"
import { PgBoss, type Queue } from "pg-boss"

import { parameters } from "@/lib/config"
import type { Database, Executor } from "@/lib/data-access"

// The job queue. A job carries only the id of its run, because the
// queue's tables sit outside row-level security; the worker reads the run
// itself under its scope.
export const runQueue = "runs"
export const deadRunQueue = "runs-dead"
export type RunJob = { runId: string }

export const runQueueOptions = {
  // one job per run and state: a repeated start of a run is one job
  policy: "stately",
  // One automatic retry, after a growing delay
  retryLimit: parameters.automaticRetriesPerRun,
  retryDelay: 30,
  retryBackoff: true,
  // a run whose worker stops sending heartbeats is failed and retried
  heartbeatSeconds: 30,
  // a hard cap on a job's active time, above the run time limit
  expireInSeconds: parameters.runTimeLimitMinutes * 60 + 60,
  deadLetter: deadRunQueue,
} satisfies Omit<Queue, "name">

// The schema, the queues and the account role's right to add jobs. Runs in
// the migration step, as the owner; no deployable installs or migrates it.
export async function installJobQueue(
  connectionString: string,
  max = 2
) {
  const boss = new PgBoss({
    connectionString,
    max,
    supervise: false,
    schedule: false,
    registerInstance: false,
  })
  await boss.start()
  try {
    for (const [name, options] of [
      [deadRunQueue, {}],
      [runQueue, runQueueOptions],
    ] as const) {
      if (await boss.getQueue(name)) {
        const { policy: _, ...changeable } =
          options as Omit<Queue, "name">
        if (Object.keys(changeable).length > 0)
          await boss.updateQueue(name, changeable)
      } else {
        await boss.createQueue(name, options)
      }
    }
    await boss.getDb().executeSql(`
      GRANT USAGE ON SCHEMA pgboss TO platform_account;
      GRANT SELECT ON pgboss.queue TO platform_account;
      DO $$
      DECLARE jobs text;
      BEGIN
        SELECT table_name INTO jobs FROM pgboss.queue WHERE name = '${runQueue}';
        EXECUTE format('GRANT INSERT, SELECT (id) ON pgboss.%I TO platform_account', jobs);
      END $$;
    `)
  } finally {
    await boss.stop()
  }
}

// A queue client on the database's own pool. `supervise` makes it fail jobs
// whose heartbeat or time ran out; only workers supervise.
export async function openJobQueue(
  db: Database,
  options: { supervise?: boolean } = {}
) {
  const boss = new PgBoss({
    db: {
      executeSql: (text, values) =>
        db.$client.query(text, values),
    },
    migrate: false,
    schedule: false,
    supervise: options.supervise ?? false,
    // lost heartbeats and expired jobs are found within 10 s of the window
    superviseIntervalSeconds: 10,
    monitorIntervalSeconds: 10,
  })
  boss.on("error", (error) =>
    console.error("job queue error", String(error))
  )
  return boss.start()
}

const senders = new Map<Database, Promise<PgBoss>>()

// Adds the run's job in the caller's transaction, so the run and its job
// commit together. The run id is the job's key, so a repeat is one job.
export async function enqueueRun(
  db: Database,
  tx: Executor,
  runId: string
) {
  let sender = senders.get(db)
  if (!sender) {
    sender = openJobQueue(db)
    senders.set(db, sender)
  }
  const job: RunJob = { runId }
  await (
    await sender
  ).send(runQueue, job, {
    singletonKey: runId,
    db: {
      executeSql: (text, values) =>
        tx.execute(bind(text, values)),
    },
  })
}

export async function closeJobSenders() {
  const open = [...senders.values()]
  senders.clear()
  for (const sender of open) await (await sender).stop()
}

// A statement with $n placeholders as a drizzle query with bound values.
function bind(text: string, values: unknown[] = []) {
  return sql.join(
    text
      .split(/\$(\d+)/)
      .map((part, i) =>
        i % 2
          ? sql`${values[Number(part) - 1]}`
          : sql.raw(part)
      )
  )
}
