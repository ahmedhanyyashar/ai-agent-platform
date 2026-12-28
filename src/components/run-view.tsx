"use client"

import { ChevronLeft, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { ActionButton } from "@/components/action-button"
import { EventTimeline } from "@/components/event-timeline"
import { RunOutcome } from "@/components/run-outcome"
import { StatusBadge } from "@/components/status-badge"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useRunEvents } from "@/hooks/use-run-events"
import { track } from "@/lib/analytics"
import type { RunResult } from "@/lib/contracts"

type RunDetail = {
  agentId: string
  agentVersion: number
  failureReason: string | null
  failureExplanation: string | null
  result: RunResult | null
}

const terminal = [
  "completed",
  "failed",
  "cancelled",
  "skipped",
]

// Status, the failure panel, the result and the live events.
export function RunView({
  runId,
  timeZone,
  title = "Run",
  meta,
}: {
  runId: string
  timeZone: string
  title?: string
  meta?: string
}) {
  const { events, status, live, interrupted } =
    useRunEvents(runId)
  const [run, setRun] = useState<RunDetail | null>(null)
  // the number of events on screen while the viewer holds the updates
  const [held, setHeld] = useState<number | null>(null)
  // a run that ends shows everything, held or not
  const shown =
    live && held !== null ? events.slice(0, held) : events

  const seen = events.length > 0
  useEffect(() => {
    if (seen) track("run_steps_show")
  }, [seen])

  // the run's details and result exist once it has ended
  useEffect(() => {
    if (!status || !terminal.includes(status)) return
    track("run_finish", {
      status: status as
        "completed" | "failed" | "cancelled" | "skipped",
    })
    // a failed fetch keeps what is shown
    void fetch(`/api/v1/runs/${runId}`)
      .then((r) =>
        r.ok
          ? r.json()
          : Promise.reject(new Error(String(r.status)))
      )
      .then((detail: RunDetail) => setRun(detail))
      .catch(() => {})
  }, [runId, status])

  const active = status === "queued" || status === "running"
  // the cancel button's place is held while a run watched live ends, so the
  // page does not jump; a run that was already over needs no place for it
  const [watched, setWatched] = useState(false)
  if (active && !watched) setWatched(true)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/runs"
          className="flex items-center gap-1 text-xs text-muted-foreground"
        >
          <ChevronLeft
            aria-hidden="true"
            className="size-3"
          />
          Runs
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1>{title}</h1>
              <span
                key={status ?? "connecting"}
                className="enter inline-flex min-h-6 items-center"
              >
                {status ? (
                  <StatusBadge status={status} />
                ) : (
                  <span className="text-muted-foreground">
                    Connecting
                  </span>
                )}
              </span>
            </div>
            <p className="text-muted-foreground">
              {[
                meta,
                run
                  ? `Configuration version ${run.agentVersion}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {active || watched || !status ? (
            <div className="flex min-h-8 min-w-32 justify-end">
              {active ? (
                <ActionButton
                  key="cancel"
                  variant="outline"
                  onAction={async () => {
                    const response = await fetch(
                      `/api/v1/runs/${runId}/cancel`,
                      { method: "POST" }
                    )
                    if (response.ok)
                      toast.success("Run cancelled")
                    else
                      toast.error(
                        "The run could not be cancelled."
                      )
                  }}
                >
                  Cancel run
                </ActionButton>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <RunOutcome
        status={status}
        run={run}
        events={events}
      />
      <section
        className="flex flex-col gap-2"
        data-tour={
          run && events.length > 0
            ? "run-events"
            : undefined
        }
      >
        <div className="flex min-h-7 items-center justify-between gap-4">
          <h2 className="text-xs text-muted-foreground">
            {live
              ? "What the agent is doing"
              : "What the agent did"}
          </h2>
          {live ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setHeld(
                  held === null ? events.length : null
                )
              }
            >
              {held === null
                ? "Pause updates"
                : "Resume updates"}
            </Button>
          ) : null}
        </div>
        <Card>
          <CardContent>
            <EventTimeline
              events={shown}
              timeZone={timeZone}
              follow={held === null && live}
              status={status}
            />
          </CardContent>
        </Card>
      </section>
      {interrupted && live ? (
        <Alert
          variant="warning"
          role="status"
          className="enter"
        >
          <TriangleAlert aria-hidden="true" />
          <AlertDescription>
            The connection was lost. Reconnecting; no events
            are missed.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
