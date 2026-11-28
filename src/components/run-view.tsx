"use client"

import { useEffect, useState } from "react"

import { EventTimeline } from "@/components/event-timeline"
import { ResultSections } from "@/components/result-sections"
import { StatusBadge } from "@/components/status-badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useRunEvents } from "@/hooks/use-run-events"
import type { RunResult } from "@/lib/contracts"

export function RunView({ runId }: { runId: string }) {
  const { events, status, live } = useRunEvents(runId)
  const [result, setResult] = useState<RunResult | null>(
    null
  )
  // the result exists once the run has completed (FR-53)
  useEffect(() => {
    if (status !== "completed") return
    void fetch(`/api/v1/runs/${runId}`)
      .then((r) => r.json())
      .then((run: { result: RunResult | null }) =>
        setResult(run.result)
      )
      .catch(() => setResult(null))
  }, [runId, status])
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {status ? (
              <StatusBadge status={status} />
            ) : (
              "Connecting"
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <h2>Events</h2>
          <EventTimeline events={events} />
          {live ? null : (
            <p className="text-helper text-muted-foreground">
              The run has ended.
            </p>
          )}
        </CardContent>
      </Card>
      {result ? <ResultSections result={result} /> : null}
    </div>
  )
}
