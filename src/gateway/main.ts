import { loadConfig } from "@/lib/config"
import { createLogger } from "@/lib/telemetry"

import { createGatewayServer } from "./server"

const { env } = loadConfig("gateway")
const log = createLogger({ app: "gateway" }, env.LOG_LEVEL)
const server = createGatewayServer()

server.listen(env.PORT, () =>
  log.info("gateway listening", { port: env.PORT })
)
process.on("SIGTERM", () => server.close())
process.on("SIGINT", () => server.close())
