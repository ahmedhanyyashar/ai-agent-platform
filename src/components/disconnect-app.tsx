"use client"

import { useRouter } from "next/navigation"

import { ConfirmAction } from "@/components/confirm-action"

// SRF-10: disconnecting destroys the stored credential and leaves agents
// that use the app needing a connection (FR-29, BR-12).
export function DisconnectApp({
  app,
  name,
}: {
  app: string
  name: string
}) {
  const router = useRouter()
  return (
    <ConfirmAction
      trigger={`Disconnect ${name}`}
      title={`Disconnect ${name}`}
      description={`Disconnecting ${name} deletes its stored access. Agents that use it will need a connection again and skip their due runs.`}
      confirmLabel="Disconnect permanently"
      keepLabel="Keep connected"
      done={`${name} disconnected`}
      onConfirm={async () => {
        const r = await fetch(
          `/api/v1/connections/${encodeURIComponent(app)}`,
          { method: "DELETE" }
        )
        if (r.ok) router.refresh()
        return r.ok
      }}
    />
  )
}
