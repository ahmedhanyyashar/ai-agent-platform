"use client"

import { useEffect, useState } from "react"

import { EventTimeline } from "@/components/event-timeline"
import { FailurePanel } from "@/components/failure-panel"
import { ResultSections } from "@/components/result-sections"
import { StatusBadge } from "@/components/status-badge"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useRunEvents } from "@/hooks/use-run-events"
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

// SRF-9: status, the failure panel, the result and the live events.
export function RunView({
  runId,
  timeZone,
}: {
  runId: string
  timeZone: string
}) {
  const { events, status, live, interrupted } =
    useRunEvents(runId)
  const [run, setRun] = useState<RunDetail | null>(null)
  const [following, setFollowing] = useState(true)

  // the run's details and result exist once it has ended (FR-47, FR-53)
  useEffect(() => {
    if (!status || !terminal.includes(status)) return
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

  return (
    <div className="flex flex-col gap-6">
      {interrupted && live ? (
        <Alert role="status">
          <AlertDescription>
            The connection was lost. Reconnecting; no events
            are missed.
          </AlertDescription>
        </Alert>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>
            {status ? (
              <StatusBadge status={status} />
            ) : (
              "Connecting"
            )}
          </CardTitle>
          {status === "queued" || status === "running" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void fetch(`/api/v1/runs/${runId}/cancel`, {
                  method: "POST",
                })
              }
            >
              Cancel run
            </Button>
          ) : null}
          {run ? (
            <p className="text-helper text-muted-foreground">
              Configuration version {run.agentVersion}
            </p>
          ) : null}
        </CardHeader>
      </Card>
      {status === "failed" &&
      run?.failureReason &&
      run.failureExplanation ? (
        <FailurePanel
          agentId={run.agentId}
          reason={run.failureReason}
          explanation={run.failureExplanation}
        />
      ) : null}
      {run?.result ? (
        <ResultSections result={run.result} />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Events</h2>
          </CardTitle>
          {live ? (
            <Button
              type="button"
              variant="outline"
              aria-pressed={!following}
              onClick={() => setFollowing(!following)}
            >
              {following
                ? "Stop auto-scroll"
                : "Resume auto-scroll"}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <EventTimeline
            events={events}
            timeZone={timeZone}
            follow={following && live}
          />
          {live ? null : (
            <p className="text-helper text-muted-foreground">
              The run has ended.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
