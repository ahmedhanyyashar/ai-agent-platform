"use client"

import { useRouter } from "next/navigation"

import { AgentForm, type AgentValues } from "./agent-form"

// SRF-6: edit a saved agent; a save creates a new version (FR-20).
export function EditAgent({
  agentId,
  initial,
}: {
  agentId: string
  initial: AgentValues
}) {
  const router = useRouter()
  return (
    <AgentForm
      initial={initial}
      submitLabel="Save changes"
      onSubmit={async (values) => {
        const response = await fetch(
          `/api/v1/agents/${agentId}`,
          {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(values),
          }
        )
        if (response.ok) {
          router.refresh()
          return
        }
        const data = (await response.json()) as {
          message?: string
          details?: { fields?: string[] }
        }
        return {
          fields: data.details?.fields,
          message: data.message,
        }
      }}
    />
  )
}
