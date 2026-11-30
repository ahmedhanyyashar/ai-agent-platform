import { sql } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { testDatabase } from "../../../tests/support/db"
import {
  twoAccounts,
  type Tenant,
} from "../../../tests/support/two-accounts"
import {
  createRun,
  getRun,
  listRunEvents,
  withAccount,
  withSystem,
} from "./index"

const store = await testDatabase()
await store.reset()
const { a, b } = await twoAccounts(store.db)

// The tables are read from the store, so a table added later is covered
// without editing this file.
const { rows: tables } = await store.pool.query<{
  name: string
  key: string
  secured: boolean
}>(`
  select c.relname as name,
         case when c.relname = 'accounts' then 'id' else 'account_id' end as key,
         c.relrowsecurity and c.relforcerowsecurity as secured
  from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
    -- plans, apps disabled and support counts are shared data, operator
    -- sessions belong to operators and sign-in limits to client addresses:
    -- no account owns a row
    and c.relname not in ('plans', 'operator_sessions', 'disabled_apps', 'support_counts', 'sign_in_limits')
  order by c.relname`)

afterAll(() => store.close())

// A write that the store refuses by permission or by policy changes nothing.
async function changed(
  scope: Tenant,
  statement: (key: string) => string,
  table: { name: string; key: string }
) {
  try {
    const result = await withAccount(
      store.db,
      scope.accountId,
      (s) => s.tx.execute(sql.raw(statement(table.key)))
    )
    return result.rowCount ?? 0
  } catch {
    return 0
  }
}

describe.each(tables)("isolation of $name", (table) => {
  it("BR-1: has row-level security enforced", () => {
    expect(table.secured).toBe(true)
  })

  it("BR-1: another account's context reads none of the rows", async () => {
    const seen = await withAccount(
      store.db,
      b.accountId,
      (s) =>
        s.tx.execute(
          sql.raw(
            `select 1 from "${table.name}" where "${table.key}" = '${a.accountId}'`
          )
        )
    )
    expect(seen.rows).toHaveLength(0)
  })

  it("BR-1: no account context reads no row", async () => {
    const client = await store.pool.connect()
    try {
      await client.query("begin")
      await client.query("set local role platform_account")
      const seen = await client.query(
        `select 1 from "${table.name}"`
      )
      expect(seen.rows).toHaveLength(0)
    } finally {
      await client.query("rollback")
      client.release()
    }
  })

  it("BR-1: another account's context cannot write the rows", async () => {
    const { rows } = await store.pool.query<{
      row: unknown
    }>(
      `select to_jsonb(t) as row from "${table.name}" t where "${table.key}" = $1 limit 1`,
      [a.accountId]
    )
    const copy = JSON.stringify(rows[0].row)
    await expect(
      withAccount(store.db, b.accountId, (s) =>
        s.tx.execute(
          sql.raw(
            `insert into "${table.name}" select * from jsonb_populate_record(null::"${table.name}", '${copy}'::jsonb)`
          )
        )
      )
    ).rejects.toThrow()
    expect(
      await changed(
        b,
        (key) =>
          `update "${table.name}" set "${key}" = "${key}" where "${key}" = '${a.accountId}'`,
        table
      )
    ).toBe(0)
    expect(
      await changed(
        b,
        (key) =>
          `delete from "${table.name}" where "${key}" = '${a.accountId}'`,
        table
      )
    ).toBe(0)
  })
})

describe("repositories", () => {
  it("BR-1: refuse another account's run, events and agent", async () => {
    await withAccount(
      store.db,
      b.accountId,
      async (scope) => {
        expect(await getRun(scope, a.runId)).toBeNull()
        expect(await listRunEvents(scope, a.runId)).toEqual(
          []
        )
        expect(await createRun(scope, a.agentId)).toBeNull()
      }
    )
  })

  it("BR-1: serve the account's own run and events", async () => {
    await withAccount(
      store.db,
      a.accountId,
      async (scope) => {
        expect((await getRun(scope, a.runId))?.id).toBe(
          a.runId
        )
        expect(
          await listRunEvents(scope, a.runId)
        ).toHaveLength(1)
      }
    )
  })
})

describe("store", () => {
  it("ENT-13: an account reads the plans and cannot change them", async () => {
    await withAccount(store.db, a.accountId, async (s) => {
      expect(
        (await s.tx.execute(sql`select 1 from plans`)).rows
      ).not.toHaveLength(0)
    })
    await expect(
      withAccount(store.db, a.accountId, (s) =>
        s.tx.execute(
          sql`update plans set agents_quota = 99`
        )
      )
    ).rejects.toThrow()
  })

  it("BR-1: refuses a run that names another account's agent", async () => {
    await expect(
      withAccount(store.db, b.accountId, (s) =>
        s.tx.execute(
          sql`insert into runs (account_id, agent_id) values (${b.accountId}, ${a.agentId})`
        )
      )
    ).rejects.toThrow()
  })

  it("BR-9: keeps events append only", async () => {
    await expect(
      withAccount(store.db, a.accountId, (s) =>
        s.tx.execute(
          sql`update run_events set step = 'changed' where run_id = ${a.runId}`
        )
      )
    ).rejects.toThrow()
  })

  it("the worker identity reaches runs of every account but not the accounts table", async () => {
    const runs = await withSystem(store.db, "worker", (s) =>
      s.tx.execute(sql`select id from runs`)
    )
    expect(runs.rows.length).toBeGreaterThanOrEqual(2)
    await expect(
      withSystem(store.db, "worker", (s) =>
        s.tx.execute(sql`select id from accounts`)
      )
    ).rejects.toThrow()
  })
})
