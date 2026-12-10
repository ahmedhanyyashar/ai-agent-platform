"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ActionButton } from "@/components/action-button"
import { track } from "@/lib/analytics"

// After starting a run the button stays disabled this long, so a quick
// second click cannot queue a second request.
const cooldownMs = 2000

// Starts a new run of the agent and opens it; a refusal is said beside it.
export function RunStarter({
  agentId,
  label = "Run now",
}: {
  agentId: string
  label?: string
}) {
  const router = useRouter()

  async function start() {
    try {
      const response = await fetch("/api/v1/runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ agentId }),
      })
      const body = (await response.json()) as {
        id?: string
        message?: string
      }
      if (response.ok && body.id) {
        track("run_start")
        toast.success("Run started")
        router.push(`/runs/${body.id}`)
      } else {
        toast.error(
          body.message ?? "The run could not be started."
        )
      }
    } catch {
      toast.error("The run could not be started.")
    }
  }

  return (
    <ActionButton onAction={start} cooldownMs={cooldownMs}>
      {label}
    </ActionButton>
  )
}
