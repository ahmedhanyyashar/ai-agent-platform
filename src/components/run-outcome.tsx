"use client"

import { CircleAlert } from "lucide-react"
import Link from "next/link"

import { ResultSections } from "@/components/result-sections"
import { RunStarter } from "@/components/run-starter"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { RunEvent, RunResult } from "@/lib/contracts"

export type RunOutcomeDetail = {
  agentId: string
  failureReason: string | null
  failureExplanation: string | null
  result: RunResult | null
}

// Where a run's outcome is held. The section exists from the first
// render and keeps its height, so the result, the failure or the cancelled
// line replaces the waiting line in place. A failure says what happened with
// its one action: reconnect when an app stopped working, otherwise run again
//.
export function RunOutcome({
  status,
  run,
  events = [],
}: {
  status: string | null
  run: RunOutcomeDetail | null
  events?: RunEvent[]
}) {
  // a failed run with steps that worked is partly completed
  const worked = events.filter(
    (e) => e.outcome === "succeeded"
  ).length
  const ended =
    status === "completed" ||
    status === "failed" ||
    status === "cancelled" ||
    status === "skipped"
  let body: React.ReactNode
  if (status === "completed" && run?.result) {
    body = <ResultSections result={run.result} />
  } else if (ended && !run) {
    body = <Line>Loading the outcome…</Line>
  } else if (
    status === "failed" &&
    run?.failureExplanation
  ) {
    body = (
      <Card className="enter">
        <CardContent className="flex flex-col gap-3">
          <p className="flex items-center gap-2 font-medium">
            <CircleAlert
              aria-hidden="true"
              className="size-4 text-danger"
            />
            {worked > 0
              ? "Partly completed"
              : "What happened"}
          </p>
          {worked > 0 ? (
            <p>
              {worked === 1
                ? "1 step worked."
                : `${worked} steps worked.`}{" "}
              {run.result
                ? "The run then stopped. What it did is saved below."
                : "The run then stopped, and no result was saved."}
            </p>
          ) : null}
          <p>{run.failureExplanation}</p>
          {run.result ? (
            <ResultSections result={run.result} />
          ) : null}
          <div>
            {run.failureReason === "connection_invalid" ? (
              <Button asChild>
                <Link href="/apps">Reconnect the app</Link>
              </Button>
            ) : (
              <RunStarter
                agentId={run.agentId}
                label="Run again"
              />
            )}
          </div>
        </CardContent>
      </Card>
    )
  } else if (status === "cancelled" && run) {
    body = (
      <Card className="enter">
        <CardContent className="flex flex-col gap-3">
          <p>This run was cancelled.</p>
          <div>
            <RunStarter
              agentId={run.agentId}
              label="Run again"
            />
          </div>
        </CardContent>
      </Card>
    )
  } else if (status === "skipped") {
    body = <Line>This run was skipped.</Line>
  } else if (ended) {
    body = <Line>This run ended without a result.</Line>
  } else {
    body = (
      <Line>
        The outcome appears here when the run ends.
      </Line>
    )
  }
  return (
    <section
      aria-labelledby="outcome"
      className="flex min-h-40 flex-col gap-2"
    >
      <h2
        id="outcome"
        className="text-xs text-muted-foreground"
      >
        Outcome
      </h2>
      {body}
    </section>
  )
}

function Line({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent>
        <p className="text-muted-foreground">{children}</p>
      </CardContent>
    </Card>
  )
}
