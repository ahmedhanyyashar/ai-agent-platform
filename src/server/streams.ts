import { setTimeout as sleep } from "node:timers/promises"

import {
  getRun,
  listRunEvents,
  withAccount,
  type Database,
} from "@/lib/data-access"

const terminal = [
  "completed",
  "failed",
  "cancelled",
  "skipped",
]

// Server-sent events of one run (AD-9): the events after the cursor, then
// the run's status, then `end` once the run is finished. The store is the
// source, so a reconnecting client resumes from its last event id.
export function runEventStream(opts: {
  db: Database
  accountId: string
  runId: string
  after: number
  signal: AbortSignal
  pollMs?: number
}) {
  const {
    db,
    accountId,
    runId,
    signal,
    pollMs = 500,
  } = opts
  const encoder = new TextEncoder()
  let cursor = opts.after
  let lastStatus = ""

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) =>
        controller.enqueue(encoder.encode(text))
      try {
        while (!signal.aborted) {
          const { run, events } = await withAccount(
            db,
            accountId,
            async (scope) => ({
              run: await getRun(scope, runId),
              events: await listRunEvents(
                scope,
                runId,
                cursor
              ),
            })
          )
          if (!run) break
          for (const event of events) {
            cursor = event.sequence
            send(
              `id: ${event.sequence}\nevent: run-event\ndata: ${JSON.stringify(
                {
                  runId,
                  sequence: event.sequence,
                  at: event.at.toISOString(),
                  step: event.step,
                  outcome: event.outcome,
                }
              )}\n\n`
            )
          }
          if (run.status !== lastStatus) {
            lastStatus = run.status
            send(
              `event: status\ndata: ${JSON.stringify({ status: run.status })}\n\n`
            )
          }
          if (terminal.includes(run.status)) {
            // events are written before the run finishes, so a
            // finished run with no new events is fully delivered
            if (events.length === 0) {
              send("event: end\ndata: {}\n\n")
              break
            }
            continue
          }
          await sleep(pollMs, undefined, { signal })
        }
      } catch {
        // aborted by the client: nothing left to send
      }
      controller.close()
    },
  })
}
