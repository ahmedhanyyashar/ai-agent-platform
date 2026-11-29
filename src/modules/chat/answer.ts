import {
  createUIMessageStream,
  type LanguageModel,
  type UIMessageChunk,
} from "ai"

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
  streamAnswer,
  type Message,
} from "@/modules/model-gateway"

import { chatContext } from "./context"
import { declineMessage, isWriteRequest } from "./decline"
import { awaitReadReply, queueReadRun } from "./read-run"

const modelTimeoutMs = 60_000
const historyShown = 10
const pendingNotice =
  "Still reading from your apps. The answer will appear in this thread; reload the page to see it."

export type ChatDeps = {
  db: Database
  model?: LanguageModel
  // with the catalog, a question for an agent that has apps to read from
  // is answered by a read-only run of the worker (BD-33)
  catalog?: CatalogEntry[]
}

export type SendResult =
  | { ok: true; stream: ReadableStream<UIMessageChunk> }
  | { ok: false; reason: "not_found" | "unavailable" }

// A stream that carries one finished text.
function textStream(text: string) {
  return createUIMessageStream({
    execute: ({ writer }) => {
      writer.write({ type: "text-start", id: "reply" })
      writer.write({
        type: "text-delta",
        id: "reply",
        delta: text,
      })
      writer.write({ type: "text-end", id: "reply" })
    },
  })
}

// FR-58 to FR-61, BR-18: stores the message, then answers it as a stream of
// UI message chunks. A write request is declined without asking the model.
// An agent with apps to read from is answered by a read-only run of the
// worker. Otherwise the model answers from the configuration and the
// recorded latest run, token by token; when an app the agent needs has no
// valid connection the answer names it and how to restore it. Without a
// reasoning service the question is kept and the answer is unavailable.
export async function streamMessage(
  deps: ChatDeps,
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
    return { ok: true, stream: textStream(declineMessage) }
  }
  if (deps.catalog) {
    const run = await queueReadRun(
      db,
      accountId,
      agentId,
      deps.catalog
    )
    if (run) {
      return {
        ok: true,
        stream: createUIMessageStream({
          execute: async ({ writer }) => {
            const reply = await awaitReadReply(
              db,
              accountId,
              agentId,
              run.id
            )
            writer.write({
              type: "text-start",
              id: "reply",
            })
            writer.write({
              type: "text-delta",
              id: "reply",
              delta: reply ?? pendingNotice,
            })
            writer.write({ type: "text-end", id: "reply" })
          },
        }),
      }
    }
  }
  if (!deps.model)
    return { ok: false, reason: "unavailable" }
  const messages: Message[] = [
    { role: "system", content: prepared.system },
    ...prepared.history.map((m): Message => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
    })),
  ]
  const note =
    prepared.invalidApps.length > 0
      ? `\n\nNote: the connection to ${prepared.invalidApps.join(", ")} is not valid, so I could not read from it. Reconnect it on the Apps page.`
      : ""
  const answer = await streamAnswer(
    { db, model: deps.model },
    {
      purpose: "chat",
      accountId,
      messages,
      timeoutMs: modelTimeoutMs,
      onEnd: async (full) => {
        await store(full + note)
      },
    }
  )
  if (!answer) return { ok: false, reason: "unavailable" }
  return {
    ok: true,
    stream: createUIMessageStream({
      execute: async ({ writer }) => {
        writer.write({ type: "text-start", id: "reply" })
        try {
          for await (const delta of answer.textStream) {
            writer.write({
              type: "text-delta",
              id: "reply",
              delta,
            })
          }
          await answer.text
        } catch {
          writer.write({
            type: "error",
            errorText:
              "The reasoning service did not answer. Try again.",
          })
          return
        }
        if (note) {
          writer.write({
            type: "text-delta",
            id: "reply",
            delta: note,
          })
        }
        writer.write({ type: "text-end", id: "reply" })
      },
    }),
  }
}
