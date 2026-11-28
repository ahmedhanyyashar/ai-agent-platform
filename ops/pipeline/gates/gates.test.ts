import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import { scanEndpoint } from "./endpoint-scan"
import { findSecrets, repositoryFiles } from "./secret-scan"

describe("secret scan", () => {
  it("BR-19: fails on a secret planted in source", () => {
    const planted = [
      'const key = "AKIA' + 'ABCDEFGHIJKLMNOP"',
      'const url = "postgres://app:hunter22@db.example.com/x"',
      'const apiKey = "' + "q".repeat(24) + '"',
      "-----BEGIN RSA " + "PRIVATE KEY-----",
    ].join("\n")
    expect(
      findSecrets("src/lib/example.ts", planted).map(
        (f) => f.line
      )
    ).toEqual([1, 2, 3, 4])
  })

  it("passes source that reads secrets from elsewhere", () => {
    const clean = [
      "const url = process.env.DATABASE_URL",
      'const token = await vault.read("connection")',
      'const label = "password"',
    ].join("\n")
    expect(
      findSecrets("src/lib/example.ts", clean)
    ).toEqual([])
  })

  it("leaves the local stack and the tests alone", () => {
    const local =
      'DATABASE_URL="postgres://root:password@localhost/x"'
    expect(findSecrets(".env.test", local)).toEqual([])
    expect(
      findSecrets("docker/compose.yaml", local)
    ).toEqual([])
  })

  it("passes on the repository", () => {
    const files = repositoryFiles()
    expect(files.length).toBeGreaterThan(0)
    expect(
      files.flatMap((file) =>
        findSecrets(file, readFileSync(file, "utf8"))
      )
    ).toEqual([])
  })
})

describe("endpoint scan", () => {
  const reply = (status: number, location?: string) =>
    (() =>
      Promise.resolve(
        new Response(null, {
          status,
          headers: location ? { location } : {},
        })
      )) as unknown as typeof fetch

  it("NFR-9: refuses an address that is not https", async () => {
    expect(
      await scanEndpoint(
        "http://app.example.com",
        reply(200)
      )
    ).toHaveLength(1)
  })

  it("NFR-9: refuses a host that serves plain http", async () => {
    expect(
      await scanEndpoint(
        "https://app.example.com",
        reply(200)
      )
    ).toHaveLength(1)
  })

  it("NFR-9: accepts a redirect to https or a refused connection", async () => {
    expect(
      await scanEndpoint(
        "https://app.example.com",
        reply(301, "https://app.example.com/")
      )
    ).toEqual([])
    const refused = (() =>
      Promise.reject(
        new TypeError("fetch failed")
      )) as unknown as typeof fetch
    expect(
      await scanEndpoint("https://app.example.com", refused)
    ).toEqual([])
  })
})
