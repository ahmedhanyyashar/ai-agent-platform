"use client"

import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"

export function SignOut() {
  const router = useRouter()
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        void fetch("/api/v1/auth/sign-out", {
          method: "POST",
        }).then(() => router.push("/sign-in"))
      }}
    >
      Sign out
    </Button>
  )
}
