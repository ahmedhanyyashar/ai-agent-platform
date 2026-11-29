import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import { loadConfig, type AppName } from "@/lib/config"

type Environment = {
  name: string
  applications: Record<
    string,
    {
      variables: Record<string, string>
      supplied: string[]
    }
  >
  publicEndpoints: string[]
}

// Values the deployment supplies at start-up: addresses from the provider,
// connection strings from the vault.
const supplied: Record<string, string> = {
  NEXT_PUBLIC_APP_URL: "https://app.example.com",
  DATABASE_URL:
    "postgres://user:pw@db.example.com:5432/app",
  GATEWAY_URL: "https://gateway.internal.example.com",
  TELEMETRY_ENDPOINT: "https://telemetry.example.com",
  AUTH_PROVIDERS: JSON.stringify([
    {
      id: "google",
      name: "Google",
      issuer: "https://accounts.google.com",
      clientId: "client",
      clientSecret: "secret",
    },
  ]),
  ALLOWED_IDENTITIES: "google:owner@example.com",
  OPERATOR_IDENTITIES: "google:owner@example.com",
  GITHUB_CLIENT_ID: "client",
  GITHUB_CLIENT_SECRET: "secret",
  MODEL_PROVIDER: "openai",
  MODEL_NAME: "a-model",
  MODEL_API_KEY: "a-key",
}

describe.each(["development", "staging"])(
  "%s environment",
  (name) => {
    const environment = JSON.parse(
      readFileSync(`ops/environments/${name}.json`, "utf8")
    ) as Environment

    it.each(["web", "worker", "gateway"] as AppName[])(
      "AD-15: gives %s every variable it needs, valid",
      (app) => {
        const { variables, supplied: names } =
          environment.applications[app]
        const source = {
          ...variables,
          ...Object.fromEntries(
            names.map((n) => [n, supplied[n]])
          ),
        }
        expect(() => loadConfig(app, source)).not.toThrow()
      }
    )

    it("AD-15: names only applications that exist as public endpoints", () => {
      for (const app of environment.publicEndpoints) {
        expect(
          Object.keys(environment.applications)
        ).toContain(app)
      }
    })

    it("BR-19: serves deployed environments without local addresses or stored secrets", () => {
      if (name === "development") return
      expect(JSON.stringify(environment)).not.toMatch(
        /localhost|password|:\/\/\w+:\w+@/i
      )
    })
  }
)
