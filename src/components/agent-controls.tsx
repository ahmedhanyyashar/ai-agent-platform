"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { ActionButton } from "@/components/action-button"
import { ConfirmAction } from "@/components/confirm-action"

// SRF-6: pause or resume an agent (FR-22, FR-23) and delete it after a
// confirmation that names what is lost (FR-24).
export function AgentControls({
  agentId,
  paused,
}: {
  agentId: string
  paused: boolean
}) {
  const router = useRouter()

  async function send(path: string, method: string) {
    const response = await fetch(
      `/api/v1/agents/${agentId}${path}`,
      { method }
    )
    return response.ok
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <ActionButton
          variant="outline"
          onAction={async () => {
            if (
              await send(
                paused ? "/resume" : "/pause",
                "POST"
              )
            ) {
              toast.success(
                paused ? "Agent resumed" : "Agent paused"
              )
              router.refresh()
            } else {
              toast.error("That did not work. Try again.")
            }
          }}
        >
          {paused ? "Resume agent" : "Pause agent"}
        </ActionButton>
        <ConfirmAction
          trigger="Delete agent"
          title="Delete this agent?"
          description="Deleting this agent removes its schedule, runs, results and chat. This cannot be undone."
          confirmLabel="Delete permanently"
          keepLabel="Keep agent"
          done="Agent deleted"
          onConfirm={async () => {
            const ok = await send("", "DELETE")
            if (ok) router.push("/agents")
            return ok
          }}
        />
      </div>
    </div>
  )
}
