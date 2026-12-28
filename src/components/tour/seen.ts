import { useSyncExternalStore } from "react"

// Whether this browser has been offered the tour. A preference of the device,
// kept in local storage; without storage the offer is not shown again until
// the next page load.
const key = "tour-seen"
const changed = "tour-seen"
let remembered = false

function read() {
  try {
    return remembered || localStorage.getItem(key) !== null
  } catch {
    return remembered
  }
}

export function markTourSeen() {
  remembered = true
  try {
    localStorage.setItem(key, "1")
  } catch {
    // storage refused: the flag in memory still holds
  }
  window.dispatchEvent(new Event(changed))
}

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange)
  return () => window.removeEventListener(changed, onChange)
}

// True in the server render, so the offer never flashes for a returning user.
export function useTourSeen() {
  return useSyncExternalStore(subscribe, read, () => true)
}
