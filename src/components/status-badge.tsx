import type { RunStatus } from "@/lib/contracts"

const labels: Record<RunStatus, string> = {
  queued: "Queued",
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  skipped: "Skipped",
}

export function StatusBadge({
  status,
}: {
  status: RunStatus
}) {
  return (
    <strong data-status={status}>{labels[status]}</strong>
  )
}
