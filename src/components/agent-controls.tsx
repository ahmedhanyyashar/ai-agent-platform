"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmAction } from "@/components/confirm-action"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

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
  const [failed, setFailed] = useState(false)

  async function send(path: string, method: string) {
    const response = await fetch(
      `/api/v1/agents/${agentId}${path}`,
      { method }
    )
    setFailed(!response.ok)
    return response.ok
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            void send(
              paused ? "/resume" : "/pause",
              "POST"
            ).then((ok) => ok && router.refresh())
          }
        >
          {paused ? "Resume agent" : "Pause agent"}
        </Button>
        <ConfirmAction
          trigger="Delete agent"
          title="Delete this agent?"
          description="Deleting this agent removes its schedule, runs, results and chat. This cannot be undone."
          confirmLabel="Delete permanently"
          keepLabel="Keep agent"
          onConfirm={async () => {
            const ok = await send("", "DELETE")
            if (ok) router.push("/agents")
            return ok
          }}
        />
      </div>
      {failed ? (
        <Alert role="alert" variant="destructive">
          <AlertDescription>
            That did not work. Try again.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}
