"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useConfirmation } from "@/components/use-confirmation"

// SRF-10: disconnecting destroys the stored credential and leaves agents
// that use the app needing a connection (FR-29, BR-12).
export function DisconnectApp({
  app,
  name,
}: {
  app: string
  name: string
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

  if (!confirming) {
    return (
      <Button
        ref={trigger}
        type="button"
        variant="outline"
        onClick={() => setConfirming(true)}
      >
        Disconnect {name}
      </Button>
    )
  }
  return (
    <Alert
      role="alertdialog"
      onKeyDown={onKeyDown}
      aria-label={`Disconnect ${name}`}
    >
      <AlertDescription className="flex flex-col gap-2">
        <p>
          Disconnecting {name} deletes its stored access.
          Agents that use it will need a connection again
          and skip their due runs.
        </p>
        {failed ? (
          <p role="alert">That did not work. Try again.</p>
        ) : null}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={() =>
              void fetch(
                `/api/v1/connections/${encodeURIComponent(app)}`,
                { method: "DELETE" }
              ).then((r) => {
                setFailed(!r.ok)
                if (r.ok) router.refresh()
              })
            }
          >
            Disconnect permanently
          </Button>
          <Button
            ref={cancel}
            type="button"
            variant="outline"
            onClick={() => setConfirming(false)}
          >
            Keep connected
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}
