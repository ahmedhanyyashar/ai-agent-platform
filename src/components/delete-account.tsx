"use client"

import { useRouter } from "next/navigation"

import { ConfirmAction } from "@/components/confirm-action"

// SRF-11, PAT-6: deleting the account names what it removes and asks for a
// confirmation (FR-7).
export function DeleteAccount() {
  const router = useRouter()
  return (
    <ConfirmAction
      trigger="Delete account"
      title="Delete account"
      description="Deleting the account cancels every queued and running run, signs you out everywhere and removes all your agents, runs, results, chats and stored app access. This cannot be undone."
      confirmLabel="Delete account permanently"
      keepLabel="Keep account"
      done="Account deletion requested"
      onConfirm={async () => {
        const r = await fetch("/api/v1/account", {
          method: "DELETE",
        })
        if (r.ok) router.push("/sign-in")
        return r.ok
      }}
    />
  )
}
