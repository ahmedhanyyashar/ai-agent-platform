"use client"

import { useEffect, useState } from "react"

import type { RunEvent, RunStatus } from "@/lib/contracts"

// Subscribes to the live stream of a run. The browser reconnects by itself
// and resumes after the last event it saw.
export function useRunEvents(runId: string) {
  const [events, setEvents] = useState<RunEvent[]>([])
  const [status, setStatus] = useState<RunStatus | null>(
    null
  )
  const [live, setLive] = useState(true)

  useEffect(() => {
    const source = new EventSource(
      `/api/v1/runs/${runId}/stream`
    )
    source.addEventListener("run-event", (message) => {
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
    })
    return () => source.close()
  }, [runId])

  return { events, status, live }
}
