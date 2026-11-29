import {
  addMessage,
  ensureThread,
  getAgent,
  listMessages,
  withAccount,
  type Database,
} from "@/lib/data-access"
import type { CatalogEntry } from "@/modules/connections"
import {
  generate,
  type Message,
  type ReasoningProvider,
} from "@/modules/model-gateway"

import { chatContext } from "./context"
import { declineMessage, isWriteRequest } from "./decline"
import { awaitReadReply, queueReadRun } from "./read-run"

const modelTimeoutMs = 20_000
const historyShown = 10

export type SendResult =
  | { ok: true; reply: string }
  | {
      ok: false
      reason: "not_found" | "unavailable" | "pending"
    }

// FR-58 to FR-61, BR-18: stores the message, then answers it. A write
// request is declined without asking the model. Otherwise the model answers
// from the configuration and the recorded latest run, and when an app the
// agent needs has no valid connection the answer names it and how to
// restore it. Without a reasoning service the question is kept and the
// answer is unavailable.
export async function sendMessage(
  deps: {
    db: Database
    provider?: ReasoningProvider
    // with the catalog, a question for an agent that has apps to read from
    // is answered by a read-only run of the worker (BD-33)
    catalog?: CatalogEntry[]
  },
  accountId: string,
  agentId: string,
  text: string
): Promise<SendResult> {
  const { db } = deps
  const prepared = await withAccount(
    db,
    accountId,
    async (scope) => {
      const agent = await getAgent(scope, agentId)
      const thread =
        agent && (await ensureThread(scope, agentId))
      if (!agent || !thread) return null
      await addMessage(scope, thread.id, "user", text)
      const history = (
        await listMessages(scope, thread.id)
      ).slice(-historyShown)
      return {
        threadId: thread.id,
        history,
        ...(await chatContext(scope, agent)),
      }
    }
  )
  if (!prepared) return { ok: false, reason: "not_found" }

  const store = (reply: string) =>
    withAccount(db, accountId, (scope) =>
      addMessage(scope, prepared.threadId, "agent", reply)
    )

  if (isWriteRequest(text)) {
    await store(declineMessage)
    return { ok: true, reply: declineMessage }
  }
  if (deps.catalog) {
    const run = await queueReadRun(
      db,
      accountId,
      agentId,
      deps.catalog
    )
    if (run) {
      const reply = await awaitReadReply(
        db,
        accountId,
        agentId,
        run.id
      )
      return reply
        ? { ok: true, reply }
        : { ok: false, reason: "pending" }
    }
  }
  if (!deps.provider)
    return { ok: false, reason: "unavailable" }
  const messages: Message[] = [
    { role: "system", content: prepared.system },
    ...prepared.history.map((m): Message => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
    })),
  ]
  const generated = await generate(
    { db, provider: deps.provider },
    {
      purpose: "chat",
      accountId,
      messages,
      timeoutMs: modelTimeoutMs,
    }
  )
  if (!generated.ok)
    return { ok: false, reason: "unavailable" }
  const note =
    prepared.invalidApps.length > 0
      ? `\n\nNote: the connection to ${prepared.invalidApps.join(", ")} is not valid, so I could not read from it. Reconnect it on the Apps page.`
      : ""
  const reply = generated.reply.text + note
  await store(reply)
  return { ok: true, reply }
}
