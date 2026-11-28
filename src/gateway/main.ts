import { loadConfig } from "@/lib/config"
import { createLogger, startMetrics } from "@/lib/telemetry"

import { createGatewayServer } from "./server"

const { env } = loadConfig("gateway")
const log = createLogger({ app: "gateway" }, env.LOG_LEVEL)
const stopMetrics = startMetrics({
  app: "gateway",
  endpoint: env.TELEMETRY_ENDPOINT,
})
const server = createGatewayServer(log)

server.listen(env.PORT, () =>
  log.info("gateway listening", { port: env.PORT })
)
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    server.close()
    void stopMetrics()
  })
}
