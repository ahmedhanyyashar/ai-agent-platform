"use client"

import { useEffect, useRef } from "react"

import type { RunEvent } from "@/lib/contracts"

// DS-15: ordered events announced politely; with `follow` the list keeps its
// newest event in view, and the viewer can stop that.
export function EventTimeline({
  events,
  follow = false,
}: {
  events: RunEvent[]
  follow?: boolean
}) {
  const end = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (follow)
      end.current?.scrollIntoView?.({ block: "nearest" })
  }, [events.length, follow])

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
      className="flex max-h-80 flex-col gap-1 overflow-y-auto"
    >
      {events.map((event, i) => (
        <li
          key={event.sequence}
          ref={i === events.length - 1 ? end : undefined}
        >
          <time
            dateTime={event.at}
            className="text-helper text-muted-foreground"
          >
            {new Date(event.at).toLocaleTimeString(
              "en-GB",
              {
                timeZone: "UTC",
              }
            )}{" "}
            UTC
          </time>{" "}
          <span className="identifier">{event.step}</span>:{" "}
          {event.outcome}
        </li>
      ))}
    </ol>
  )
}
