import {
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest"

import type { Vault } from "@/lib/secrets"
import {
  purgeDeleted,
  requestDeletion,
} from "@/modules/account"
import { requestRun } from "@/modules/runs"

import { testDatabase } from "../support/db"
import { twoAccounts } from "../support/two-accounts"

const store = await testDatabase()
afterAll(() => store.close())

let a: Awaited<ReturnType<typeof twoAccounts>>["a"]
let b: Awaited<ReturnType<typeof twoAccounts>>["b"]
let destroyed: string[]
let failOnce: boolean

const vault = {
  destroy: async (id: string) => {
    if (failOnce) {
      failOnce = false
      throw new Error("vault unavailable")
    }
    destroyed.push(id)
  },
} as unknown as Vault

beforeEach(async () => {
  await store.reset()
  ;({ a, b } = await twoAccounts(store.db))
  destroyed = []
  failOnce = false
})

async function rowsOf(accountId: string) {
  const { rows } = await store.pool.query<{
    t: string
    n: number
  }>(
    `select c.table_name as t from information_schema.columns c
     join information_schema.tables x using (table_schema, table_name)
     where c.table_schema = 'public' and c.column_name = 'account_id'
       and x.table_type = 'BASE TABLE' and c.table_name <> 'audit_records'`
  )
  const left: Record<string, number> = {}
  for (const { t } of rows) {
    const r = await store.pool.query(
      `select count(*)::int as n from "${t}" where account_id = $1`,
      [accountId]
    )
    if (r.rows[0].n > 0) left[t] = r.rows[0].n
  }
  const acc = await store.pool.query(
    "select count(*)::int as n from accounts where id = $1",
    [accountId]
  )
  if (acc.rows[0].n > 0) left.accounts = acc.rows[0].n
  return left
}

describe("account deletion", () => {
  it("FR-87: a request cancels queued and running runs, ends sessions and starts none after", async () => {
    await store.pool.query(
      "update runs set status = 'running' where id = $1",
      [a.runId]
    )
    expect(
      await requestDeletion(store.db, a.accountId)
    ).toBe(true)
    expect(
      await requestDeletion(store.db, a.accountId)
    ).toBe(false)
    const open = await store.pool.query(
      "select count(*)::int as n from runs where account_id = $1 and status in ('queued','running')",
      [a.accountId]
    )
    expect(open.rows[0].n).toBe(0)
    const { rows } = await store.pool.query(
      "select count(*)::int as n from sessions where account_id = $1 and revoked_at is null",
      [a.accountId]
    )
    expect(rows[0].n).toBe(0)
    expect(
      await requestRun(store.db, a.accountId, a.agentId)
    ).toMatchObject({ ok: false, condition: "deleting" })
  })

  it("BR-24: the pipeline removes every row and credential of the account and only that account", async () => {
    expect(
      Object.keys(await rowsOf(a.accountId)).length
    ).toBeGreaterThan(8)
    await requestDeletion(store.db, a.accountId)
    expect(await purgeDeleted(store.db, vault)).toBe(1)
    expect(await rowsOf(a.accountId)).toEqual({})
    expect(destroyed).toHaveLength(1)
    expect(
      Object.keys(await rowsOf(b.accountId)).length
    ).toBeGreaterThan(8)
    expect(await purgeDeleted(store.db, vault)).toBe(0)
    const audit = await store.pool.query(
      "select count(*)::int as n from audit_records where account_id = $1",
      [a.accountId]
    )
    expect(audit.rows[0].n).toBe(1)
  })

  it("FR-89: a demo account past its lifetime is removed without a request; a fresh one stays", async () => {
    await store.pool.query(
      "update accounts set demo = true, created_at = now() - interval '25 hours' where id = $1",
      [a.accountId]
    )
    await store.pool.query(
      "update accounts set demo = true where id = $1",
      [b.accountId]
    )
    expect(await purgeDeleted(store.db, vault)).toBe(1)
    expect(await rowsOf(a.accountId)).toEqual({})
    expect(
      Object.keys(await rowsOf(b.accountId)).length
    ).toBeGreaterThan(8)
  })

  it("an interrupted pass leaves the account listed and the next pass completes it", async () => {
    await requestDeletion(store.db, a.accountId)
    failOnce = true
    await expect(
      purgeDeleted(store.db, vault)
    ).rejects.toThrow()
    expect(
      Object.keys(await rowsOf(a.accountId)).length
    ).toBeGreaterThan(8)
    expect(await purgeDeleted(store.db, vault)).toBe(1)
    expect(await rowsOf(a.accountId)).toEqual({})
  })

  it("the purger identity reaches only accounts whose deletion was requested", async () => {
    const client = await store.pool.connect()
    try {
      await client.query("begin")
      await client.query("set local role platform_purger")
      const r = await client.query(
        "select count(*)::int as n from agents"
      )
      expect(r.rows[0].n).toBe(0)
      await client.query("delete from agents")
      await client.query("rollback")
    } finally {
      client.release()
    }
    expect(
      Object.keys(await rowsOf(a.accountId)).length
    ).toBeGreaterThan(8)
  })
})

describe("deletion pipeline coverage", () => {
  it("every table with an account id has a purger policy, except the audit records", async () => {
    const { rows } = await store.pool.query<{ t: string }>(
      `select c.table_name as t from information_schema.columns c
       join information_schema.tables x using (table_schema, table_name)
       where c.table_schema = 'public' and c.column_name = 'account_id'
         and x.table_type = 'BASE TABLE' and c.table_name <> 'audit_records'
         and not exists (
           select 1 from pg_policies p
           where p.schemaname = 'public' and p.tablename = c.table_name
             and p.policyname = 'purger_access')`
    )
    expect(rows).toEqual([])
  })
})
