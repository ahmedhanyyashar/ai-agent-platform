"use client"

import { useEffect, useRef } from "react"

import type { RunEvent } from "@/lib/contracts"
import { formatTime } from "@/lib/time"

// DS-15: ordered events announced politely; with `follow` the list keeps its
// newest event in view, and the viewer can stop that.
export function EventTimeline({
  events,
  timeZone,
  follow = false,
}: {
  events: RunEvent[]
  timeZone: string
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
            {formatTime(event.at, timeZone, "time")}
          </time>{" "}
          <span className="identifier">{event.step}</span>:{" "}
          {event.outcome}
        </li>
      ))}
    </ol>
  )
}
