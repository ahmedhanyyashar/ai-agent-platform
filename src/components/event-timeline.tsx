"use client"

import { Check } from "lucide-react"
import { useEffect, useRef } from "react"

import { Spinner } from "@/components/ui/spinner"
import {
  Trace,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace"
import type { RunEvent } from "@/lib/contracts"
import { formatTime } from "@/lib/time"

// DS-15: ordered steps announced politely; the newest one shows as running
// while the run is live. With `follow` the list keeps its newest step in
// view, and the viewer can stop that.
export function EventTimeline({
  events,
  timeZone,
  follow = false,
}: {
  events: RunEvent[]
  timeZone: string
  follow?: boolean
}) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (follow)
      end.current?.scrollIntoView?.({ block: "nearest" })
  }, [events.length, follow])

  if (events.length === 0) {
    return (
      <p className="text-muted-foreground">No steps yet.</p>
    )
  }
  return (
    <Trace
      role="log"
      aria-label="Run events"
      className="max-h-80 overflow-y-auto"
    >
      {events.map((event, i) => {
        const last = i === events.length - 1
        return (
          <div
            key={event.sequence}
            ref={last ? end : undefined}
          >
            <TraceLine
              status={
                last && follow ? "running" : undefined
              }
            >
              <TraceIcon>
                {last && follow ? <Spinner /> : <Check />}
              </TraceIcon>
              <TraceTitle>
                <span className="identifier">
                  {event.step}
                </span>
                : {event.outcome}
              </TraceTitle>
              <TraceDescription>
                <time dateTime={event.at}>
                  {formatTime(event.at, timeZone, "time")}
                </time>
              </TraceDescription>
            </TraceLine>
          </div>
        )
      })}
    </Trace>
  )
}
