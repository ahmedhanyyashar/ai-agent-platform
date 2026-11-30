"use client"

import { ErrorState } from "@/components/error-state"

import "./globals.css"

// A failure of the root layout itself: the boundary brings its own document.
export default function GlobalError(props: {
  error: unknown
  retry: () => void
}) {
  return (
    <html lang="en">
      <body>
        <ErrorState {...props} />
      </body>
    </html>
  )
}
