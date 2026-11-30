"use client"

import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { usePendingAction } from "@/hooks/use-pending-action"

// The spinner inside a busy button; the button's own state is aria-busy.
export function PendingIcon({ show }: { show: boolean }) {
  return show ? (
    <Spinner
      data-icon="inline-start"
      role="presentation"
      aria-hidden="true"
      aria-label={undefined}
    />
  ) : null
}

// ED-19: a button whose action is a request. It is disabled with a spinner
// while the request runs, so it cannot be submitted twice; `cooldownMs`
// keeps it disabled a little longer after the request ends.
export function ActionButton({
  onAction,
  cooldownMs,
  disabled,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick"> & {
  onAction: () => Promise<unknown>
  cooldownMs?: number
}) {
  const { run, busy, spinner } =
    usePendingAction(cooldownMs)
  return (
    <Button
      type="button"
      {...props}
      disabled={disabled || busy}
      aria-busy={busy}
      onClick={() => void run(onAction)}
    >
      <PendingIcon show={spinner} />
      {children}
    </Button>
  )
}
