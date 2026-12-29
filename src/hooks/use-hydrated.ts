"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => {}

// False in the server render and until the page has hydrated, true after.
// A form that handles its submit in script disables its submit button
// while this is false: before hydration the browser would submit it
// natively (a reload that drops the input).
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}
