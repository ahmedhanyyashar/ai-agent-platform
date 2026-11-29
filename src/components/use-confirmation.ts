import { useEffect, useRef, useState } from "react"

// FR-55: an inline confirmation moves focus to its safe choice when it opens
// and returns it to the control that opened it when it closes.
export function useConfirmation() {
  const [confirming, setConfirming] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const opened = useRef(false)
  useEffect(() => {
    if (confirming) {
      opened.current = true
      cancel.current?.focus()
    } else if (opened.current) {
      trigger.current?.focus()
    }
  }, [confirming])
  return {
    confirming,
    setConfirming,
    trigger,
    cancel,
    // Escape closes the confirmation
    onKeyDown: (event: { key: string }) => {
      if (event.key === "Escape") setConfirming(false)
    },
  }
}
