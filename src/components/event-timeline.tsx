import type { RunEvent } from "@/lib/contracts"

export function EventTimeline({
  events,
}: {
  events: RunEvent[]
}) {
  if (events.length === 0) {
    return (
      <p className="text-muted-foreground">
        No events yet.
      </p>
    )
  }
  return (
    <ol
      aria-label="Run events"
      aria-live="polite"
      className="flex flex-col gap-1"
    >
      {events.map((event) => (
        <li key={event.sequence}>
          <time
            dateTime={event.at}
            className="text-helper text-muted-foreground"
          >
            {new Date(event.at).toLocaleTimeString()}
          </time>{" "}
          <span className="identifier">{event.step}</span>:{" "}
          {event.outcome}
        </li>
      ))}
    </ol>
  )
}
