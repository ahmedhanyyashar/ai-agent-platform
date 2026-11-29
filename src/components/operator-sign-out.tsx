"use client"

import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"

export function OperatorSignOut() {
  const router = useRouter()
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        void fetch("/api/v1/operator/sign-out", {
          method: "POST",
        }).then(() => router.push("/operator/sign-in"))
      }}
    >
      Sign out
    </Button>
  )
}
