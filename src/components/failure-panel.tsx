"use client"

import { CircleAlert } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

// PAT-5: what happened in plain words, and one primary action: reconnect
// when an app stopped working, otherwise run again (FR-47).
export function FailurePanel({
  agentId,
  reason,
  explanation,
}: {
  agentId: string
  reason: string
  explanation: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  async function runAgain() {
    setError(null)
    const response = await fetch("/api/v1/runs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ agentId }),
    })
    const body = (await response.json()) as {
      id?: string
      message?: string
    }
    if (response.ok && body.id) {
      router.push(`/runs/${body.id}`)
    } else {
      setError(
        body.message ?? "The run could not be started."
      )
    }
  }

  return (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>What happened</AlertTitle>
      <AlertDescription className="flex flex-col gap-3">
        <p>{explanation}</p>
        {reason === "connection_invalid" ? (
          <div>
            <Button asChild>
              <Link href="/apps">Reconnect the app</Link>
            </Button>
          </div>
        ) : (
          <div>
            <Button
              type="button"
              onClick={() => void runAgain()}
            >
              Run again
            </Button>
          </div>
        )}
        {error ? <p role="alert">{error}</p> : null}
      </AlertDescription>
    </Alert>
  )
}
