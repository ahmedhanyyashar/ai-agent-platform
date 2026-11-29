import { randomUUID } from "node:crypto"

import {
  addMessage,
  appendRunEvent,
  createAccountWithIdentity,
  createCreationSession,
  createRun,
  ensureAccount,
  ensureAgent,
  ensureThread,
  insertResult,
  insertSession,
  notifyConnectionLost,
  recordAudit,
  recordConnection,
  recordUsage,
  saveAgentVersion,
  withAccount,
  withSystem,
  type Database,
} from "@/lib/data-access"

export type Tenant = {
  accountId: string
  agentId: string
  runId: string
}

// Two accounts that each own an agent, a run and an event, so a test can act
// as one and try to reach the other.
export async function twoAccounts(db: Database) {
  const seed = async (): Promise<Tenant> => {
    const accountId = await withSystem(
      db,
      "auth",
      async (scope) => {
        const id = await createAccountWithIdentity(scope, {
          provider: "test",
          subject: randomUUID(),
          email: null,
          timezone: "UTC",
        })
        await insertSession(scope, randomUUID(), id)
        return id
      }
    )
    const agentId = randomUUID()
    const run = await withAccount(
      db,
      accountId,
      async (scope) => {
        await ensureAccount(scope)
        await ensureAgent(scope, {
          id: agentId,
          name: "agent",
        })
        await saveAgentVersion(scope, agentId, {
          name: "agent",
          image: null,
          description: "",
          objective: "o",
          instructions: "i",
          outputFormat: "f",
          skills: [],
          schedule: { kind: "manual" },
        })
        await createCreationSession(scope, "seed prompt")
        const thread = await ensureThread(scope, agentId)
        await addMessage(scope, thread!.id, "user", "seed")
        await recordUsage(scope, {
          purpose: "seed",
          inputTokens: 1,
          outputTokens: 1,
          outcome: "ok",
        })
        await recordConnection(scope, {
          app: "seed",
          permissions: [],
        })
        return createRun(scope, agentId)
      }
    )
    if (!run) throw new Error("seed run was not created")
    await withSystem(db, "worker", (scope) =>
      appendRunEvent(scope, {
        runId: run.id,
        accountId,
        step: "seed",
        outcome: "started",
      })
    )
    await withSystem(db, "worker", (scope) =>
      insertResult(scope, {
        runId: run.id,
        accountId,
        result: { sections: [], references: [] },
      })
    )
    await withSystem(db, "gateway", (scope) =>
      notifyConnectionLost(scope, accountId, "seed")
    )
    await withSystem(db, "operator", (scope) =>
      recordAudit(scope, {
        accountId,
        operator: "seed",
        action: "suspend",
        reason: "seed",
      })
    )
    return { accountId, agentId, runId: run.id }
  }
  return { a: await seed(), b: await seed() }
}
