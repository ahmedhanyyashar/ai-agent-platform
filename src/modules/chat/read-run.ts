import {
  reasonExplanations,
  type ReasonCode,
} from "@/lib/contracts"
import {
  addMessage,
  createRun,
  ensureThread,
  getAgent,
  getAgentVersion,
  getRun,
  isDeleting,
  isSuspended,
  listMessages,
  withAccount,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import { enqueueRun } from "@/lib/jobs"
import { missingApps } from "@/modules/agents"
import type { CatalogEntry } from "@/modules/connections"
import type { Message } from "@/modules/model-gateway"

import { chatContext } from "./context"

const historyShown = 10
const pollMs = 500

// BD-33: how long a chat request waits for the worker's answer.
export const readWaitMs = 45_000

// BR-18, FR-58: queues a read-only run that lets the agent read from its
// connected apps to answer the thread's latest question. Only read actions
// of apps with a valid connection are offered, and the gateway refuses any
// write in a read-only run. Null when the agent is not the account's, the
// account cannot run, or there is nothing to read from.
export function queueReadRun(
  db: Database,
  accountId: string,
  agentId: string,
  catalog: CatalogEntry[]
): Promise<RunRow | null> {
  return withAccount(db, accountId, async (scope) => {
    const agent = await getAgent(scope, agentId)
    if (
      !agent ||
      (await isSuspended(scope)) ||
      (await isDeleting(scope))
    ) {
      return null
    }
    const config = await getAgentVersion(
      scope,
      agent.id,
      agent.currentVersion
    )
    const invalid = new Set(
      await missingApps(
        scope,
        agent.id,
        agent.currentVersion
      )
    )
    const reads = new Set(
      catalog.flatMap(({ adapter }) =>
        adapter.actions
          .filter((a) => a.kind === "read")
          .map((a) => `${adapter.app}.${a.id}`)
      )
    )
    const snapshot = (config?.skills ?? [])
      .filter((s) => !invalid.has(s.app))
      .flatMap((s) => s.actions.map((a) => `${s.app}.${a}`))
      .filter((name) => reads.has(name))
    if (snapshot.length === 0) return null
    const run = await createRun(scope, agent.id, snapshot, {
      agentVersion: agent.currentVersion,
      mode: "read_only",
    })
    if (run) await enqueueRun(db, scope.tx, run.id)
    return run
  })
}

// The opening of the model's conversation for a read-only run: what the
// agent knows (configuration, latest run, thread) and the instruction to
// read, never to change.
export async function readRunOpening(
  db: Database,
  run: { accountId: string; agentId: string }
): Promise<Message[] | null> {
  return withAccount(db, run.accountId, async (scope) => {
    const agent = await getAgent(scope, run.agentId)
    const thread =
      agent && (await ensureThread(scope, agent.id))
    if (!agent || !thread) return null
    const { system } = await chatContext(scope, agent)
    const history = (
      await listMessages(scope, thread.id)
    ).slice(-historyShown)
    return [
      {
        role: "system",
        content: `${system}\nYou may read from the user's apps with the actions you are given to answer the latest question; answer in plain text. You cannot change anything.`,
      },
      ...history.map((m): Message => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content,
      })),
    ]
  })
}

// Stores the agent's answer in the thread; nothing when the agent is gone.
export async function recordReadReply(
  db: Database,
  run: { accountId: string; agentId: string },
  outcome:
    | { ok: true; text: string }
    | { ok: false; reason: ReasonCode }
) {
  const text = outcome.ok
    ? outcome.text
    : `I could not read from your apps just now: ${reasonExplanations[outcome.reason]} Try again in a moment.`
  await withAccount(db, run.accountId, async (scope) => {
    const thread = await ensureThread(scope, run.agentId)
    if (thread)
      await addMessage(scope, thread.id, "agent", text)
  })
}

// Waits until the run has ended and returns the answer the worker stored,
// or null when it is still going after `readWaitMs`.
export async function awaitReadReply(
  db: Database,
  accountId: string,
  agentId: string,
  runId: string,
  waitMs = readWaitMs
) {
  const until = Date.now() + waitMs
  while (Date.now() < until) {
    const done = await withAccount(
      db,
      accountId,
      async (scope) => {
        const run = await getRun(scope, runId)
        if (
          run &&
          (run.status === "queued" ||
            run.status === "running")
        ) {
          return null
        }
        const thread = await ensureThread(scope, agentId)
        const last = thread
          ? (await listMessages(scope, thread.id)).at(-1)
          : undefined
        return {
          reply:
            last?.role === "agent" ? last.content : null,
        }
      }
    )
    if (done) return done.reply
    await new Promise((resolve) =>
      setTimeout(resolve, pollMs)
    )
  }
  return null
}
