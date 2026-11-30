"use client"

import Link from "next/link"
import { useEffect } from "react"

import { Button } from "@/components/ui/button"

// The error boundary of a route segment: the content document's message for
// an unexpected failure and the next actions, never a blank page.
export function ErrorState({
  error,
  retry,
  home = "/",
}: {
  error: unknown
  retry: () => void
  home?: "/" | "/operator"
}) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1>Something went wrong</h1>
      <p role="alert">
        Something went wrong on our side. Try again.
      </p>
      <div className="flex gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Button asChild variant="outline">
          <Link href={home}>Back to home</Link>
        </Button>
      </div>
    </main>
  )
}
