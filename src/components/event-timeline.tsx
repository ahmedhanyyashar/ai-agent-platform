import type { RunEvent } from "@/lib/contracts"

export function EventTimeline({
  events,
}: {
  events: RunEvent[]
}) {
  if (events.length === 0) return <p>No events yet.</p>
  return (
    <ol aria-label="Run events" aria-live="polite">
      {events.map((event) => (
        <li key={event.sequence}>
          <time dateTime={event.at}>
            {new Date(event.at).toLocaleTimeString()}
          </time>{" "}
          {event.step}: {event.outcome}
        </li>
      ))}
    </ol>
  )
}
