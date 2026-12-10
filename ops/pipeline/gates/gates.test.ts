import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"

import {
  scanEndpoint,
  scanPrivateEndpoint,
} from "./endpoint-scan"
import { findUnpinnedImages } from "./image-scan"
import { findSecrets, repositoryFiles } from "./secret-scan"

describe("image scan", () => {
  const pinned = "node:24-slim@sha256:" + "a".repeat(64)

  it("fails on a FROM line without a digest", () => {
    const file = [
      "FROM node:24-slim AS base",
      `FROM ${pinned} AS web`,
      "FROM base AS build",
    ].join("\n")
    expect(
      findUnpinnedImages("Dockerfile", file).map(
        (f) => f.line
      )
    ).toEqual([1])
  })

  it("passes pinned images and earlier stages", () => {
    const file = [
      `FROM ${pinned} AS base`,
      "FROM base AS build",
      `FROM --platform=linux/amd64 ${pinned}`,
    ].join("\n")
    expect(findUnpinnedImages("Dockerfile", file)).toEqual(
      []
    )
  })

  it("passes the repository Dockerfile", () => {
    expect(
      findUnpinnedImages(
        "Dockerfile",
        readFileSync("Dockerfile", "utf8")
      )
    ).toEqual([])
  })
})

describe("secret scan", () => {
  it("fails on a secret planted in source", () => {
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

  it("refuses an address that is not https", async () => {
    expect(
      await scanEndpoint(
        "http://app.example.com",
        reply(200)
      )
    ).toHaveLength(1)
  })

  it("refuses a host that serves plain http", async () => {
    expect(
      await scanEndpoint(
        "https://app.example.com",
        reply(200)
      )
    ).toHaveLength(1)
  })

  it("fails when the gateway answers from outside the private network", async () => {
    expect(
      await scanPrivateEndpoint(
        "https://gateway.example.com",
        reply(200)
      )
    ).toEqual([
      "https://gateway.example.com/health answers from outside the private network",
    ])
  })

  it("passes when the gateway is refused, forbidden or not found from outside", async () => {
    const fails = (cause: object) =>
      (() =>
        Promise.reject(
          new TypeError("fetch failed", { cause })
        )) as unknown as typeof fetch
    const timedOut = (() =>
      Promise.reject(
        new DOMException("timed out", "TimeoutError")
      )) as unknown as typeof fetch
    for (const fetchImpl of [
      fails({ code: "ECONNREFUSED" }),
      fails({ code: "UND_ERR_CONNECT_TIMEOUT" }),
      timedOut,
      reply(403),
      reply(404),
    ]) {
      expect(
        await scanPrivateEndpoint(
          "https://gateway.example.com",
          fetchImpl
        )
      ).toEqual([])
    }
  })

  it("fails when the gateway cannot be checked", async () => {
    for (const code of [
      "ENOTFOUND",
      "CERT_HAS_EXPIRED",
      "ERR_TLS_CERT_ALTNAME_INVALID",
    ]) {
      const fetchImpl = (() =>
        Promise.reject(
          new TypeError("fetch failed", { cause: { code } })
        )) as unknown as typeof fetch
      expect(
        await scanPrivateEndpoint(
          "https://gateway.example.com",
          fetchImpl
        )
      ).toEqual([
        `https://gateway.example.com/health could not be checked: ${code}`,
      ])
    }
  })

  it("accepts a redirect to https or a refused connection", async () => {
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
