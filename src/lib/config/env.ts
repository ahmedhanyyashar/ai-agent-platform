import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

type Source = Record<string, string | undefined>

const logLevel = z
  .enum(["debug", "info", "warn", "error"])
  .default("info")

// Validated once at startup: a missing or malformed variable fails the boot
// with a readable error instead of surfacing later as a runtime bug. Every
// variable an application reads is declared here and nowhere else.
export function webEnv(source: Source = process.env) {
  return createEnv({
    server: { LOG_LEVEL: logLevel },
    client: { NEXT_PUBLIC_APP_URL: z.url() },
    runtimeEnv: {
      LOG_LEVEL: source.LOG_LEVEL,
      NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
    },
    emptyStringAsUndefined: true,
  })
}

export function workerEnv(source: Source = process.env) {
  return createEnv({
    server: { LOG_LEVEL: logLevel },
    client: {},
    runtimeEnv: { LOG_LEVEL: source.LOG_LEVEL },
    emptyStringAsUndefined: true,
  })
}

export function gatewayEnv(source: Source = process.env) {
  return createEnv({
    server: { LOG_LEVEL: logLevel },
    client: {},
    runtimeEnv: { LOG_LEVEL: source.LOG_LEVEL },
    emptyStringAsUndefined: true,
  })
}
