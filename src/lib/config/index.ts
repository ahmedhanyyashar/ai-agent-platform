import {
  gatewayEnv,
  migrateEnv,
  webEnv,
  workerEnv,
} from "./env"
import { parameters } from "./parameters"

const environments = {
  web: webEnv,
  worker: workerEnv,
  gateway: gatewayEnv,
  migrate: migrateEnv,
}

export type AppName = keyof typeof environments

export function loadConfig<A extends AppName>(
  app: A,
  source: Record<string, string | undefined> = process.env
) {
  return {
    env: environments[app](source) as ReturnType<
      (typeof environments)[A]
    >,
    parameters,
  }
}

export { parameters, type Parameters } from "./parameters"
