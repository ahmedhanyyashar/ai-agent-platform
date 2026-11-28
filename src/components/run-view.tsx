"use client"

import { EventTimeline } from "@/components/event-timeline"
import { StatusBadge } from "@/components/status-badge"
import { useRunEvents } from "@/hooks/use-run-events"

export function RunView({ runId }: { runId: string }) {
  const { events, status, live } = useRunEvents(runId)
  return (
    <>
      <p>
        {status ? (
          <StatusBadge status={status} />
        ) : (
          "Connecting"
        )}
      </p>
      <h2>Events</h2>
      <EventTimeline events={events} />
      {live ? null : <p>The run has ended.</p>}
    </>
  )
}
