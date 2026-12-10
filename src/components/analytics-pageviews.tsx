"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { trackPageview } from "@/lib/analytics"

// Sends one page view per route change.
export function AnalyticsPageviews() {
  const pathname = usePathname()
  useEffect(() => {
    trackPageview(pathname)
  }, [pathname])
  return null
}
