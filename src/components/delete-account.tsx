"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useConfirmation } from "@/components/use-confirmation"

// SRF-11, PAT-6: deleting the account names what it removes and asks for a
// confirmation (FR-7).
export function DeleteAccount() {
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
        Delete account
      </Button>
    )
  }
  return (
    <Alert
      role="alertdialog"
      onKeyDown={onKeyDown}
      aria-label="Delete account"
    >
      <AlertDescription className="flex flex-col gap-2">
        <p>
          Deleting the account cancels every queued and
          running run, signs you out everywhere and removes
          all your agents, runs, results, chats and stored
          app access. This cannot be undone.
        </p>
        {failed ? (
          <p role="alert">That did not work. Try again.</p>
        ) : null}
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            onClick={() =>
              void fetch("/api/v1/account", {
                method: "DELETE",
              }).then((r) => {
                setFailed(!r.ok)
                if (r.ok) router.push("/sign-in")
              })
            }
          >
            Delete account permanently
          </Button>
          <Button
            ref={cancel}
            type="button"
            variant="outline"
            onClick={() => setConfirming(false)}
          >
            Keep account
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}
