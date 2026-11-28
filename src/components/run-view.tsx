"use client"

import { EventTimeline } from "@/components/event-timeline"
import { StatusBadge } from "@/components/status-badge"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useRunEvents } from "@/hooks/use-run-events"

export function RunView({ runId }: { runId: string }) {
  const { events, status, live } = useRunEvents(runId)
  return (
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
  )
}
