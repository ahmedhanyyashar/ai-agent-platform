"use client"

import { useEffect, useState } from "react"

import type { RunEvent, RunStatus } from "@/lib/contracts"

// Subscribes to the live stream of a run. The browser reconnects by itself
// and resumes after the last event it saw; `interrupted` is true while the
// stream is down and the run has not ended (PAT-15).
export function useRunEvents(runId: string) {
  const [events, setEvents] = useState<RunEvent[]>([])
  const [status, setStatus] = useState<RunStatus | null>(
    null
  )
  const [live, setLive] = useState(true)
  const [interrupted, setInterrupted] = useState(false)

  useEffect(() => {
    const source = new EventSource(
      `/api/v1/runs/${runId}/stream`
    )
    const heard = () => setInterrupted(false)
    source.addEventListener("open", heard)
    source.addEventListener("error", () =>
      setInterrupted(true)
    )
    source.addEventListener("run-event", (message) => {
      heard()
      const event = JSON.parse(
        (message as MessageEvent<string>).data
      ) as RunEvent
      setEvents((seen) =>
        seen.some((e) => e.sequence === event.sequence)
          ? seen
          : [...seen, event]
      )
    })
    source.addEventListener("status", (message) => {
      heard()
      setStatus(
        (
          JSON.parse(
            (message as MessageEvent<string>).data
          ) as {
            status: RunStatus
          }
        ).status
      )
    })
    source.addEventListener("end", () => {
      source.close()
      setLive(false)
      setInterrupted(false)
    })
    return () => source.close()
  }, [runId])

  return { events, status, live, interrupted }
}
