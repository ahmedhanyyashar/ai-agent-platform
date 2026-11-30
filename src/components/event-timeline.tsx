"use client"

import { Check } from "lucide-react"
import { useEffect, useRef, useState } from "react"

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
// A run waiting longer than this has likely found the run service down.
const slowStartMs = 60_000

// Before the first step: what the run is waiting for, with a spinner while it
// is live, and a plain warning once the wait is longer than usual.
function BeforeFirstStep({
  status,
}: {
  status: string | null
}) {
  const [slow, setSlow] = useState(false)
  const waiting =
    status === "queued" || status === "running"
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(
      () => setSlow(true),
      slowStartMs
    )
    return () => clearTimeout(timer)
  }, [waiting])
  if (!waiting)
    return (
      <p className="text-muted-foreground">
        The run ended before its first step.
      </p>
    )
  return (
    <div role="status" className="flex flex-col gap-1">
      <p className="flex items-center gap-2">
        <Spinner />
        {status === "queued"
          ? "Waiting to start…"
          : "Starting the first step…"}
      </p>
      {slow ? (
        <p className="text-sm text-warning">
          This is taking longer than usual. The run service
          may be down; the run starts as soon as it is back.
        </p>
      ) : null}
    </div>
  )
}

export function EventTimeline({
  events,
  timeZone,
  follow = false,
  status = null,
}: {
  events: RunEvent[]
  timeZone: string
  follow?: boolean
  status?: string | null
}) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (follow)
      end.current?.scrollIntoView?.({ block: "nearest" })
  }, [events.length, follow])

  if (events.length === 0)
    return <BeforeFirstStep status={status} />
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
            className="enter"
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
