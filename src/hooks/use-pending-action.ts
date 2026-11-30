"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

// ED-19: the spinner shows only after a request has run this long, and once
// shown stays at least this long, so quick requests never flash it.
export const spinnerDelayMs = 150
export const spinnerMinMs = 500

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

// One pending state for any action button: the button is busy from the click
// until the request ends, the spinner follows the timing above, and a
// cooldown keeps it busy a little longer after the request.
export function usePendingAction(cooldownMs = 0) {
  const [busy, setBusy] = useState(false)
  const [spinner, setSpinner] = useState(false)
  const running = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      // a second click while the first is in flight does nothing
      if (running.current) return
      running.current = true
      setBusy(true)
      let shownAt = 0
      const timer = setTimeout(() => {
        shownAt = Date.now()
        if (mounted.current) setSpinner(true)
      }, spinnerDelayMs)
      try {
        await action()
      } finally {
        clearTimeout(timer)
        const hold = shownAt
          ? Math.max(
              0,
              spinnerMinMs - (Date.now() - shownAt)
            )
          : 0
        await wait(Math.max(hold, cooldownMs))
        running.current = false
        if (mounted.current) {
          setSpinner(false)
          setBusy(false)
        }
      }
    },
    [cooldownMs]
  )

  return { run, busy, spinner }
}
