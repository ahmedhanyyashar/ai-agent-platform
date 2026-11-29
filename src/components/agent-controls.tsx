"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useConfirmation } from "@/components/use-confirmation"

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
  const {
    confirming,
    setConfirming,
    trigger,
    cancel,
    onKeyDown,
  } = useConfirmation()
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
        {confirming ? null : (
          <Button
            ref={trigger}
            type="button"
            variant="destructive"
            onClick={() => setConfirming(true)}
          >
            Delete agent
          </Button>
        )}
      </div>
      {confirming ? (
        <Alert
          role="alertdialog"
          onKeyDown={onKeyDown}
          aria-label="Confirm deletion"
        >
          <AlertDescription className="flex flex-col gap-2">
            <p>
              Deleting this agent removes its schedule,
              runs, results and chat. This cannot be undone.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="destructive"
                onClick={() =>
                  void send("", "DELETE").then(
                    (ok) => ok && router.push("/agents")
                  )
                }
              >
                Delete permanently
              </Button>
              <Button
                ref={cancel}
                type="button"
                variant="outline"
                onClick={() => setConfirming(false)}
              >
                Keep agent
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}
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
