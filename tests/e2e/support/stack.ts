import { createDatabase } from "@/lib/data-access"
import { openVault } from "@/lib/secrets"
import { saveAgent } from "@/modules/agents"

// The journeys seed what the stack cannot make without a reasoning service
// (an agent with a saved configuration, a run in a given state) straight in
// the development database, then drive everything else through the browser.
try {
  process.loadEnvFile(".env")
} catch {
  // the variables may already be set
}

export const { db, pool } = createDatabase(
  process.env.DATABASE_URL!
)

// The newest demo account, which is the visitor the last demo sign-in made.
export async function demoAccountId() {
  const { rows } = await pool.query(
    "select id from accounts where demo order by created_at desc limit 1"
  )
  return rows[0].id as string
}

export async function seedAgent(
  accountId: string,
  name: string,
  skills: { app: string; actions: string[] }[] = []
) {
  const saved = await saveAgent(db, accountId, {
    name,
    objective: "Summarise the inbox",
    instructions: "Read the inbox and summarise it.",
    outputFormat: "Summary: text",
    skills,
  })
  if (!saved.ok) throw new Error(saved.reason)
  return saved.id
}

// A run that is already running, without a job, so no worker takes it.
export async function seedRunningRun(
  accountId: string,
  agentId: string
) {
  const { rows } = await pool.query(
    `insert into runs (account_id, agent_id, status, started_at)
     values ($1, $2, 'running', now())
     returning id`,
    [accountId, agentId]
  )
  return rows[0].id as string
}

export async function addEvent(
  accountId: string,
  runId: string,
  sequence: number,
  step: string
) {
  await pool.query(
    `insert into run_events (account_id, run_id, sequence, step, outcome)
     values ($1, $2, $3, $4, 'succeeded')`,
    [accountId, runId, sequence, step]
  )
}

// children before their parents
const first = [
  "chat_messages",
  "chat_threads",
  "notifications",
  "results",
  "run_events",
  "runs",
  "agent_versions",
  "agents",
]

// The demo sign-in seeds a sample workspace; a journey that needs an empty
// account clears it first.
export async function emptyWorkspace(accountId: string) {
  for (const table of first) {
    await pool.query(
      `delete from ${table} where account_id = $1`,
      [accountId]
    )
  }
}

// Demo sign-ins are limited per address and hour, and sign-in requests per
// address and window, so every journey starts without the demo accounts and
// the sign-in counts earlier journeys made. The server may still be writing
// for the journey before, so the accounts and agents are locked first: a late
// write waits for the delete and then finds no row to refer to.
export async function clearDemoAccounts() {
  const { rows } = await pool.query<{ t: string }>(
    `select table_name as t from information_schema.columns
     where table_schema = 'public' and column_name = 'account_id'`
  )
  const others = rows
    .map((r) => r.t)
    .filter((t) => !first.includes(t))
  const demo = "select id from accounts where demo"
  const client = await pool.connect()
  try {
    await client.query("begin")
    await client.query(`${demo} for update`)
    await client.query(
      `select id from agents where account_id in (${demo}) for update`
    )
    for (const table of [...first, ...others]) {
      await client.query(
        `delete from ${table} where account_id in (${demo})`
      )
    }
    await client.query("delete from accounts where demo")
    await client.query("delete from sign_in_limits")
    await client.query("commit")
  } catch (error) {
    await client.query("rollback")
    throw error
  } finally {
    client.release()
  }
}

// A connection of the account with its credential in the development vault.
export async function seedConnection(
  accountId: string,
  app: string
) {
  const { rows } = await pool.query(
    `insert into connections (account_id, app, permissions)
     values ($1, $2, '{}') returning id`,
    [accountId, app]
  )
  await openVault({
    backend: "local",
    keyId: process.env.KEY_ID ?? "local-1",
    identity: "connections",
  }).store(rows[0].id, "seeded-credential")
}
