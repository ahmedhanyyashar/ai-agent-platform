"use client"

import { useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

// DS-11, PAT-6: a destructive action asks first, in a dialog that names what
// is lost; focus starts on the safe choice and returns to the trigger.
// `onConfirm` resolves to whether the action worked.
export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  keepLabel,
  onConfirm,
}: {
  trigger: string
  title: string
  description: string
  confirmLabel: string
  keepLabel: string
  onConfirm: () => Promise<boolean>
}) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="flex flex-col gap-3">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="outline">
            {trigger}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>
              {description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {keepLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive-solid"
              onClick={() =>
                void onConfirm().then((ok) =>
                  setFailed(!ok)
                )
              }
            >
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
