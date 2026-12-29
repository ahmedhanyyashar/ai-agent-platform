import { loadConfig } from "@/lib/config"
import { createDatabase } from "@/lib/data-access"
import { openVault } from "@/lib/secrets"
import { createLogger, startMetrics } from "@/lib/telemetry"

import { tokenAuthority } from "./auth"
import { createGatewayServer } from "./server"

const { env } = loadConfig("gateway")
const log = createLogger({ app: "gateway" }, env.LOG_LEVEL)
const stopMetrics = startMetrics({
  app: "gateway",
  endpoint: env.TELEMETRY_ENDPOINT,
})
const vault = openVault({
  backend: env.SECRETS_BACKEND,
  keyId: env.KEY_ID,
  identity: "gateway",
})
const { db, pool } = createDatabase(
  env.DATABASE_URL,
  env.DATABASE_POOL_MAX
)
const server = createGatewayServer(log, {
  db,
  tokens: tokenAuthority(
    await vault.key(env.RUN_TOKEN_KEY_ID)
  ),
  vault,
  githubClient:
    env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? {
          clientId: env.GITHUB_CLIENT_ID,
          clientSecret: env.GITHUB_CLIENT_SECRET,
        }
      : undefined,
  workerCredential: await vault.key(
    env.WORKER_CREDENTIAL_KEY_ID
  ),
})

server.listen(env.PORT, () =>
  log.info("gateway listening", { port: env.PORT })
)
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    server.close()
    void pool.end()
    void stopMetrics()
  })
}
