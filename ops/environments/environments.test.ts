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
      "gives %s every variable it needs, valid",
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

    it("names only applications that exist as public endpoints", () => {
      for (const app of environment.publicEndpoints) {
        expect(
          Object.keys(environment.applications)
        ).toContain(app)
      }
    })

    it("serves deployed environments without local addresses or stored secrets", () => {
      if (name === "development") return
      expect(JSON.stringify(environment)).not.toMatch(
        /localhost|password|:\/\/\w+:\w+@/i
      )
    })
  }
)

describe("staging environment against the infrastructure", () => {
  const tfvars = readFileSync(
    "ops/infra/environments/staging.tfvars",
    "utf8"
  )
  const staging = JSON.parse(
    readFileSync("ops/environments/staging.json", "utf8")
  ) as Environment

  const block = (name: string) =>
    tfvars.match(
      new RegExp(`^${name} = \\{\\n([\\s\\S]*?)\\n\\}`, "m")
    )![1]

  const assignments = (name: string) =>
    Object.fromEntries(
      [
        ...block(name).matchAll(
          /^\s*(\w+)\s*=\s*"([^"]*)"/gm
        ),
      ].map((m) => [m[1], m[2]])
    )

  const readers = (reader: string) =>
    [
      ...block("configuration_secrets").matchAll(
        /^\s*(\w+)\s*=.*/gm
      ),
    ]
      .filter((m) => m[0].includes(`"${reader}"`))
      .map((m) => m[1])

  it("gives web the variables the web service is given", () => {
    expect(staging.applications.web.variables).toEqual(
      assignments("web_environment")
    )
  })

  it("gives the gateway and worker the variables the backend service is given", () => {
    const { worker, gateway } = staging.applications
    expect({
      ...worker.variables,
      ...gateway.variables,
    }).toEqual(assignments("backend_environment"))
  })

  it("supplies every secret web reads, and the others only from the backend's", () => {
    const secrets = readers("web")
    expect(
      staging.applications.web.supplied
        .filter((n) => secrets.includes(n))
        .sort()
    ).toEqual([...secrets].sort())
    const backend = readers("backend")
    for (const app of ["worker", "gateway"]) {
      for (const name of staging.applications[app]
        .supplied) {
        if (/^(VAULT_|GATEWAY_URL$)/.test(name)) continue
        expect(backend).toContain(name)
      }
    }
  })
})
