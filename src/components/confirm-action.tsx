"use client"

import { toast } from "sonner"

import { PendingIcon } from "@/components/action-button"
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
import { usePendingAction } from "@/hooks/use-pending-action"

// DS-11, PAT-6: a destructive action asks first, in a dialog that names what
// is lost; focus starts on the safe choice and returns to the trigger.
// `onConfirm` resolves to whether the action worked.
export function ConfirmAction({
  trigger,
  title,
  description,
  confirmLabel,
  keepLabel,
  done,
  onConfirm,
}: {
  trigger: string
  title: string
  description: string
  confirmLabel: string
  keepLabel: string
  done: string
  onConfirm: () => Promise<boolean>
}) {
  const { run, busy, spinner } = usePendingAction()
  return (
    <div className="flex flex-col gap-3">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            aria-busy={busy}
          >
            <PendingIcon show={spinner} />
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
                void run(async () => {
                  if (await onConfirm()) toast.success(done)
                  else
                    toast.error(
                      "That did not work. Try again."
                    )
                })
              }
            >
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
