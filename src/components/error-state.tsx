"use client"

import { CircleAlert, FileQuestion } from "lucide-react"
import Link from "next/link"
import { useEffect } from "react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

const areas = {
  app: { home: "/", signIn: "/sign-in" },
  operator: {
    home: "/operator",
    signIn: "/operator/sign-in",
  },
} as const

// The one page for a failure or a missing page: what happened in plain
// words, Try again (a failure only), a way home and a way to sign in, and
// the reference to quote when asking for help.
export function ErrorState({
  error,
  retry,
  area = "app",
  notFound = false,
}: {
  error?: unknown
  retry?: () => void
  area?: "app" | "operator"
  notFound?: boolean
}) {
  useEffect(() => {
    if (error) console.error(error)
  }, [error])
  const { home, signIn } = areas[area]
  const digest =
    error &&
    typeof error === "object" &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null
  const Icon = notFound ? FileQuestion : CircleAlert
  return (
    <main className="mx-auto flex min-h-svh max-w-lg items-center p-6">
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Icon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {notFound
              ? "Page not found"
              : "Something went wrong"}
          </EmptyTitle>
          <EmptyDescription
            role={notFound ? undefined : "alert"}
          >
            {notFound
              ? "The page you are looking for does not exist or has moved."
              : "Something went wrong on our side, and the page could not be shown. Try again; if it keeps failing, the service may be misconfigured or unavailable, and the person who runs it can look the reference up in the server log."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex flex-wrap justify-center gap-2">
            {retry && (
              <Button onClick={() => retry()}>
                Try again
              </Button>
            )}
            <Button
              asChild
              variant={retry ? "outline" : "default"}
            >
              <Link href={home}>Back to home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={signIn}>Sign in</Link>
            </Button>
          </div>
          {digest && (
            <p className="text-xs text-muted-foreground">
              Reference: <code>{digest}</code>
            </p>
          )}
        </EmptyContent>
      </Empty>
    </main>
  )
}
