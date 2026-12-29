import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"
import { closeJobSenders, openJobQueue } from "@/lib/jobs"
import { openVault } from "@/lib/secrets"
import { createLogger, startMetrics } from "@/lib/telemetry"
import { purgeDeleted } from "@/modules/account"
import { demoModel } from "@/modules/demo-model"
import { modelFromConfig } from "@/modules/model-gateway"

import { createHealthServer } from "./health"
import { createRunExecutor } from "./run-executor"
import { workRuns } from "./run-jobs"
import { schedulerLoop } from "./scheduler-loop"

const { env } = loadConfig("worker")
const log = createLogger(
  { app: "worker", workerId: env.WORKER_ID },
  env.LOG_LEVEL
)
const stopMetrics = startMetrics({
  app: "worker",
  endpoint: env.TELEMETRY_ENDPOINT,
})
const vault = openVault({
  backend: env.SECRETS_BACKEND,
  keyId: env.KEY_ID,
  identity: "worker",
})
const workerCredential = (
  await vault.key(env.WORKER_CREDENTIAL_KEY_ID)
).toString("base64url")
const { db, pool } = createDatabase(
  env.DATABASE_URL,
  env.DATABASE_POOL_MAX
)
const health = createHealthServer().listen(env.PORT)
const stop = new AbortController()

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => stop.abort())
}

log.info("worker started", { port: env.PORT })
const scheduling = schedulerLoop({
  db,
  signal: stop.signal,
  purge: () => purgeDeleted(db, vault),
  onError: (error) =>
    log.error("scheduler failed; retrying with backoff", {
      error: String(error),
    }),
  onRecovered: () => log.info("scheduler recovered"),
  onGaps: (gaps) =>
    log.error("schedule reconciliation gaps", { gaps }),
})
const boss = await openJobQueue(db, { supervise: true })
await workRuns({
  boss,
  db,
  execute: createRunExecutor({
    db,
    gatewayUrl: env.GATEWAY_URL,
    workerCredential,
    workerId: env.WORKER_ID,
    log,
    model: modelFromConfig({
      provider: env.MODEL_PROVIDER,
      name: env.MODEL_NAME,
      apiKey: env.MODEL_API_KEY,
    }),
    demoModel:
      env.DEMO_REPLIES === "scripted"
        ? demoModel()
        : undefined,
    // a model of another id comes from the same provider and key
    modelFor: (id) =>
      modelFromConfig({
        provider: env.MODEL_PROVIDER,
        name: id,
        apiKey: env.MODEL_API_KEY,
      }),
  }),
})
await scheduling
// drains: runs in hand finish, or their jobs are retried elsewhere after the
// heartbeat window
await boss.stop()
await closeJobSenders()
health.close()
await pool.end()
await stopMetrics()
log.info("worker stopped")
