import {
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  MinusCircle,
  XCircle,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { RunStatus } from "@/lib/contracts"

const labels: Record<RunStatus, string> = {
  queued: "Queued",
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  skipped: "Skipped",
}

const icons = {
  queued: Clock,
  running: Loader2,
  completed: CheckCircle2,
  failed: XCircle,
  cancelled: MinusCircle,
  skipped: Circle,
} satisfies Record<RunStatus, unknown>

const variants = {
  queued: "secondary",
  running: "secondary",
  completed: "default",
  failed: "destructive",
  cancelled: "outline",
  skipped: "outline",
} as const satisfies Record<RunStatus, string>

// DS-8: icon and text together, never colour alone.
export function StatusBadge({
  status,
}: {
  status: RunStatus
}) {
  const Icon = icons[status]
  return (
    <Badge variant={variants[status]} data-status={status}>
      <Icon aria-hidden="true" />
      {labels[status]}
    </Badge>
  )
}
