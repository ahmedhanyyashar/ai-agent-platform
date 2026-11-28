"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

export function RunStarter({
  agentId,
}: {
  agentId: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)

  async function start() {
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
    <>
      <button type="button" onClick={() => void start()}>
        Start a no-op run
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </>
  )
}
