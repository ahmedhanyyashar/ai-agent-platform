"use client"

import "driver.js/dist/driver.css"
import "./tour.css"

import type { Route } from "next"
import { usePathname, useRouter } from "next/navigation"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react"

import { runTour, type Tour } from "@/lib/tour"

import { markTourSeen } from "./seen"
import { appTourSteps } from "./steps"

const StartTour = createContext<() => void>(() => {})

export function useStartTour() {
  return useContext(StartTour)
}

// The control that started the tour may be gone by its end; a keyboard user
// then continues from the page heading, not from the top of the document.
function focusHeading() {
  if (document.activeElement !== document.body) return
  const heading =
    document.querySelector<HTMLElement>("main h1")
  if (!heading) return
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}

export function TourProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const current = useRef(pathname)
  const tour = useRef<Tour | null>(null)
  const starting = useRef(false)

  useEffect(() => {
    current.current = pathname
    // leaving by the browser's back button or a redirect ends the tour
    if (tour.current && pathname !== tour.current.path())
      tour.current.stop()
  }, [pathname])

  useEffect(() => () => tour.current?.stop(), [])

  const open = useCallback(async () => {
    if (starting.current || tour.current) return
    starting.current = true
    markTourSeen()
    const steps = await appTourSteps()
    starting.current = false
    tour.current = runTour(steps, {
      currentPath: current.current,
      navigate: (path) => router.push(path as Route),
      prefetch: (path) => router.prefetch(path as Route),
      animate: !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches,
      onEnd: () => {
        tour.current = null
        requestAnimationFrame(focusHeading)
      },
    })
  }, [router])

  const start = useCallback(() => void open(), [open])

  return (
    <StartTour.Provider value={start}>
      {children}
    </StartTour.Provider>
  )
}
