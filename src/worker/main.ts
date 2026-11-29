import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"
import { openVault } from "@/lib/secrets"
import { createLogger, startMetrics } from "@/lib/telemetry"
import { purgeDeleted } from "@/modules/account"
import { modelFromConfig } from "@/modules/model-gateway"
import { reapStuckRuns } from "@/modules/runs"

import { claimLoop } from "./claim-loop"
import { createHealthServer } from "./health"
import { createRunExecutor } from "./run-executor"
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
const { db, pool } = createDatabase(env.DATABASE_URL)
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
    log.error("scheduler failed", { error: String(error) }),
  onGaps: (gaps) =>
    log.error("schedule reconciliation gaps", { gaps }),
})
await claimLoop({
  db,
  workerId: env.WORKER_ID,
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
  }),
  signal: stop.signal,
  beforeClaim: () => reapStuckRuns(db),
  onError: (error) =>
    log.error("claim failed", { error: String(error) }),
})
await scheduling
health.close()
await pool.end()
await stopMetrics()
log.info("worker stopped")
