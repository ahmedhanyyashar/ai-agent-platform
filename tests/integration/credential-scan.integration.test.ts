import { randomBytes } from "node:crypto"
import { readdir, readFile } from "node:fs/promises"
import type { AddressInfo } from "node:net"
import path from "node:path"

import { afterAll, describe, expect, it } from "vitest"

import { tokenAuthority } from "@/gateway/auth"
import { createGatewayServer } from "@/gateway/server"
import {
  createAccountWithIdentity,
  recordConnection,
  withAccount,
  withSystem,
} from "@/lib/data-access"
import { createLogger } from "@/lib/telemetry"
import { saveAgent } from "@/modules/agents"
import {
  executeClaimedRun,
  requestRun,
} from "@/modules/runs"
import { createGatewayClient } from "@/modules/runtime"

import { canaries } from "../support/canaries"
import { testDatabase } from "../support/db"
import { fakeModel, type FakeStep } from "../support/model"
import { claimNext } from "../support/runs"
import { testVault } from "../support/vault"

// SL-31, NFR-7, BR-19: a seeded credential is sent through every path that
// touches it, and afterwards no table, log line or vault file holds it in the
// clear: the app echoes it in its answer, in an error and in a thrown
// failure, and the model repeats credential-shaped text.
const store = await testDatabase()
const vault = await testVault()
const workerCredential = randomBytes(32)
// not in a form the pattern redaction knows, so only the gateway keeps it out
const credential = "kq83-opaque-connection-credential-7e1d"
const prompts: string[] = []
const lines: string[] = []
const log = createLogger({}, "debug", (line) => {
  lines.push(line)
})

let app: () => Response = () => Response.json([])
const transport = (async () =>
  app()) as unknown as typeof fetch

const gateway = createGatewayServer(log, {
  db: store.db,
  tokens: tokenAuthority(randomBytes(32)),
  workerCredential,
  vault: vault.gateway,
  fetch: transport,
}).listen(0)
const client = createGatewayClient(
  `http://127.0.0.1:${(gateway.address() as AddressInfo).port}`,
  workerCredential.toString("base64url")
)
afterAll(async () => {
  gateway.close()
  await store.close()
})

async function everyRow() {
  const { rows: tables } = await store.pool.query<{
    t: string
  }>(
    "select tablename as t from pg_tables where schemaname = 'public'"
  )
  let all = ""
  for (const { t } of tables) {
    all += (
      await store.pool.query(
        `select coalesce(string_agg(x::text, ' '), '') as s from "${t}" x`
      )
    ).rows[0].s
  }
  return all
}

async function vaultFiles() {
  let all = ""
  for (const name of await readdir(vault.dir, {
    recursive: true,
  })) {
    try {
      all += await readFile(
        path.join(vault.dir, name),
        "utf8"
      )
    } catch {
      // a directory
    }
  }
  return all
}

describe("credential scan", () => {
  it("no table, log line or vault file holds the credential in the clear", async () => {
    await store.reset()
    const accountId = await withSystem(
      store.db,
      "auth",
      (scope) =>
        createAccountWithIdentity(scope, {
          provider: "test",
          subject: "s",
          email: null,
          timezone: "UTC",
        })
    )
    const saved = await saveAgent(store.db, accountId, {
      name: "Issues",
      objective: "Report open issues",
      instructions: "List the issues",
      outputFormat: "Summary: text",
      skills: [{ app: "github", actions: ["list_issues"] }],
    })
    if (!saved.ok) throw new Error(saved.reason)
    const connection = await withAccount(
      store.db,
      accountId,
      (scope) =>
        recordConnection(scope, {
          app: "github",
          permissions: ["repository.read"],
        })
    )
    await vault.connections.store(connection.id, credential)

    const execute = async (steps: FakeStep[]) => {
      const queued = await requestRun(
        store.db,
        accountId,
        saved.id
      )
      if (!queued?.ok) throw new Error("not queued")
      const run = (await claimNext(store.db))!
      const model = fakeModel(steps)
      await executeClaimedRun(store.db, run, {
        workerId: "w1",
        gateway: client,
        log,
        model,
      })
      prompts.push(...model.seen)
      return run.id
    }
    const list = {
      text: "",
      actions: [
        {
          name: "github.list_issues",
          arguments: { repository: "o/r" },
        },
      ],
    }
    const repeats = {
      text: `Summary: ${canaries().token} and ${canaries().bearer}`,
    }

    // the app echoes the credential in its answer, and the model repeats it
    app = () =>
      Response.json([
        {
          number: 1,
          title: `echo ${credential}`,
          html_url: `https://example.test/?t=${credential}`,
        },
      ])
    await execute([list, repeats])

    // the app answers with a refusal that echoes the credential
    app = () =>
      Response.json(
        { message: `bad ${credential}` },
        { status: 403 }
      )
    await execute([list, repeats])

    // the app fails with the credential in the thrown error
    app = () => {
      throw new Error(`down ${credential}`)
    }
    await execute([list, repeats])

    const stored = await everyRow()
    expect(prompts.join("")).not.toContain(credential)
    expect(prompts.join("")).toContain("redacted")
    for (const secret of [
      credential,
      canaries().token,
      canaries().bearer,
      canaries().password,
    ]) {
      expect(stored).not.toContain(secret)
      expect(lines.join("")).not.toContain(secret)
      expect(await vaultFiles()).not.toContain(secret)
    }
    // the scan finds something to scan
    expect(stored).toContain("github")
    expect(lines.length).toBeGreaterThan(0)
  })
})
