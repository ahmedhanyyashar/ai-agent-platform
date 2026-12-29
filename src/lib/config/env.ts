import { randomUUID } from "node:crypto"

import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"

type Source = Record<string, string | undefined>

const logLevel = z
  .enum(["debug", "info", "warn", "error"])
  .default("info")
const databaseUrl = z.url()
// The reasoning service by configuration: the AI SDK provider,
// the model name and the key. All three or none.
const modelSettings = {
  MODEL_PROVIDER: z
    .enum(["openai", "anthropic", "google"])
    .optional(),
  MODEL_NAME: z.string().min(1).optional(),
  MODEL_API_KEY: z.string().min(1).optional(),
  // demo accounts are answered by a script, or by the service above
  DEMO_REPLIES: z
    .enum(["scripted", "live"])
    .default("scripted"),
}
const modelSource = (source: Source) => ({
  MODEL_PROVIDER: source.MODEL_PROVIDER,
  MODEL_NAME: source.MODEL_NAME,
  MODEL_API_KEY: source.MODEL_API_KEY,
  DEMO_REPLIES: source.DEMO_REPLIES,
})
// Connections one process may hold. The database's limit is shared by every
// process: db-f1-micro allows 25, so the defaults (3 for the pg pool, 2 for
// pg-boss during installation) keep one backend instance, three web instances
// and a migration under it. See ops/infra/README.md.
const poolMax = (fallback: number) =>
  z.coerce.number().int().min(1).max(50).default(fallback)
const telemetryEndpoint = z.url().optional()
const secretsBackend = z
  .enum(["local", "provider"])
  .default("local")
const keyId = (fallback: string) =>
  z.string().min(1).default(fallback)
const port = (fallback: number) =>
  z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(fallback)

// Identity providers by configuration: a JSON list of OpenID Connect
// providers. Adding one is a change here, not in code.
const authProviders = z
  .string()
  .default("[]")
  .transform((text, ctx) => {
    try {
      return z
        .array(
          z.object({
            id: z.string().regex(/^[a-z0-9-]+$/),
            name: z.string().min(1),
            issuer: z.url(),
            clientId: z.string().min(1),
            clientSecret: z.string().min(1),
          })
        )
        .parse(JSON.parse(text))
    } catch {
      ctx.addIssue({
        code: "custom",
        message:
          "AUTH_PROVIDERS must be a JSON list of {id, name, issuer, clientId, clientSecret}",
      })
      return z.NEVER
    }
  })
// The identities that may hold an account, as `provider:email`.
const allowedIdentities = z
  .string()
  .default("")
  .transform((text) =>
    text
      .split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  )

// The proxies in front of the web application that each append the address
// they saw to x-forwarded-for; 0 means none. Production must name it, since
// the sign-in limit counts by that address.
const proxyHops = z.coerce.number().int().min(0).max(5)
const requiredProxyHops = z.coerce
  .number({
    error:
      "TRUSTED_PROXY_HOPS must be set in production: the number of proxies in front of the web application that append to x-forwarded-for (0 for none; set TRUSTED_PROXY_HOPS=0 for a local start, see .env.example)",
  })
  .int()
  .min(0)
  .max(5)

// Validated once at startup: a missing or malformed variable fails the boot
// with a readable error instead of surfacing later as a runtime bug. Every
// variable an application reads is declared here and nowhere else.
export function webEnv(source: Source = process.env) {
  return createEnv({
    server: {
      LOG_LEVEL: logLevel,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: poolMax(3),
      TELEMETRY_ENDPOINT: telemetryEndpoint,
      SECRETS_BACKEND: secretsBackend,
      KEY_ID: keyId("local-1"),
      AUTH_PROVIDERS: authProviders,
      ALLOWED_IDENTITIES: allowedIdentities,
      // identities that may sign in to the operator console
      OPERATOR_IDENTITIES: allowedIdentities,
      // one-click operator sign-in of a local demo run (`pnpm demo`)
      DEMO_OPERATOR: z.enum(["0", "1"]).default("0"),
      TRUSTED_PROXY_HOPS:
        source.NODE_ENV === "production"
          ? requiredProxyHops
          : proxyHops.default(1),
      GITHUB_CLIENT_ID: z.string().min(1).optional(),
      GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
      SLACK_CLIENT_ID: z.string().min(1).optional(),
      SLACK_CLIENT_SECRET: z.string().min(1).optional(),
      NOTION_CLIENT_ID: z.string().min(1).optional(),
      NOTION_CLIENT_SECRET: z.string().min(1).optional(),
      // where the web application asks the gateway to revoke a connection
      GATEWAY_URL: z.url().optional(),
      ...modelSettings,
    },
    client: {
      NEXT_PUBLIC_APP_URL: z.url(),
      NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
      NEXT_PUBLIC_POSTHOG_HOST: z.url().optional(),
      NEXT_PUBLIC_POSTHOG_REPLAY: z
        .enum(["0", "1"])
        .optional(),
    },
    runtimeEnv: {
      LOG_LEVEL: source.LOG_LEVEL,
      DATABASE_URL: source.DATABASE_URL,
      DATABASE_POOL_MAX: source.DATABASE_POOL_MAX,
      TELEMETRY_ENDPOINT: source.TELEMETRY_ENDPOINT,
      SECRETS_BACKEND: source.SECRETS_BACKEND,
      KEY_ID: source.KEY_ID,
      AUTH_PROVIDERS: source.AUTH_PROVIDERS,
      ALLOWED_IDENTITIES: source.ALLOWED_IDENTITIES,
      OPERATOR_IDENTITIES: source.OPERATOR_IDENTITIES,
      DEMO_OPERATOR: source.DEMO_OPERATOR,
      TRUSTED_PROXY_HOPS: source.TRUSTED_PROXY_HOPS,
      GITHUB_CLIENT_ID: source.GITHUB_CLIENT_ID,
      GITHUB_CLIENT_SECRET: source.GITHUB_CLIENT_SECRET,
      SLACK_CLIENT_ID: source.SLACK_CLIENT_ID,
      SLACK_CLIENT_SECRET: source.SLACK_CLIENT_SECRET,
      NOTION_CLIENT_ID: source.NOTION_CLIENT_ID,
      NOTION_CLIENT_SECRET: source.NOTION_CLIENT_SECRET,
      GATEWAY_URL: source.GATEWAY_URL,
      ...modelSource(source),
      NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_POSTHOG_KEY:
        source.NEXT_PUBLIC_POSTHOG_KEY,
      NEXT_PUBLIC_POSTHOG_HOST:
        source.NEXT_PUBLIC_POSTHOG_HOST,
      NEXT_PUBLIC_POSTHOG_REPLAY:
        source.NEXT_PUBLIC_POSTHOG_REPLAY,
    },
    emptyStringAsUndefined: true,
  })
}

export function workerEnv(source: Source = process.env) {
  return createEnv({
    server: {
      LOG_LEVEL: logLevel,
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: poolMax(3),
      GATEWAY_URL: z.url(),
      TELEMETRY_ENDPOINT: telemetryEndpoint,
      WORKER_ID: z
        .string()
        .min(1)
        .default(
          () => `worker-${randomUUID().slice(0, 8)}`
        ),
      PORT: port(4001),
      SECRETS_BACKEND: secretsBackend,
      KEY_ID: keyId("local-1"),
      WORKER_CREDENTIAL_KEY_ID: keyId(
        "worker-credential-1"
      ),
      ...modelSettings,
    },
    client: {},
    runtimeEnv: {
      ...modelSource(source),
      LOG_LEVEL: source.LOG_LEVEL,
      DATABASE_URL: source.DATABASE_URL,
      DATABASE_POOL_MAX: source.DATABASE_POOL_MAX,
      GATEWAY_URL: source.GATEWAY_URL,
      TELEMETRY_ENDPOINT: source.TELEMETRY_ENDPOINT,
      WORKER_ID: source.WORKER_ID,
      PORT: source.PORT,
      SECRETS_BACKEND: source.SECRETS_BACKEND,
      KEY_ID: source.KEY_ID,
      WORKER_CREDENTIAL_KEY_ID:
        source.WORKER_CREDENTIAL_KEY_ID,
    },
    emptyStringAsUndefined: true,
  })
}

export function gatewayEnv(source: Source = process.env) {
  return createEnv({
    server: {
      LOG_LEVEL: logLevel,
      PORT: port(4002),
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: poolMax(3),
      TELEMETRY_ENDPOINT: telemetryEndpoint,
      SECRETS_BACKEND: secretsBackend,
      KEY_ID: keyId("local-1"),
      RUN_TOKEN_KEY_ID: keyId("run-token-1"),
      WORKER_CREDENTIAL_KEY_ID: keyId(
        "worker-credential-1"
      ),
      // the OAuth client of the apps, for revoking a grant
      GITHUB_CLIENT_ID: z.string().min(1).optional(),
      GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
    },
    client: {},
    runtimeEnv: {
      GITHUB_CLIENT_ID: source.GITHUB_CLIENT_ID,
      GITHUB_CLIENT_SECRET: source.GITHUB_CLIENT_SECRET,
      LOG_LEVEL: source.LOG_LEVEL,
      PORT: source.PORT,
      DATABASE_URL: source.DATABASE_URL,
      DATABASE_POOL_MAX: source.DATABASE_POOL_MAX,
      TELEMETRY_ENDPOINT: source.TELEMETRY_ENDPOINT,
      SECRETS_BACKEND: source.SECRETS_BACKEND,
      KEY_ID: source.KEY_ID,
      RUN_TOKEN_KEY_ID: source.RUN_TOKEN_KEY_ID,
      WORKER_CREDENTIAL_KEY_ID:
        source.WORKER_CREDENTIAL_KEY_ID,
    },
    emptyStringAsUndefined: true,
  })
}

// Command-line tools that only reach the store (migrations).
export function migrateEnv(source: Source = process.env) {
  return createEnv({
    server: {
      DATABASE_URL: databaseUrl,
      DATABASE_POOL_MAX: poolMax(3),
      JOB_QUEUE_POOL_MAX: poolMax(2),
    },
    client: {},
    runtimeEnv: {
      DATABASE_URL: source.DATABASE_URL,
      DATABASE_POOL_MAX: source.DATABASE_POOL_MAX,
      JOB_QUEUE_POOL_MAX: source.JOB_QUEUE_POOL_MAX,
    },
    emptyStringAsUndefined: true,
  })
}
