"use client"

import { useRouter } from "next/navigation"

export function SignOut() {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => {
        void fetch("/api/v1/auth/sign-out", {
          method: "POST",
        }).then(() => router.push("/sign-in"))
      }}
    >
      Sign out
    </button>
  )
}
