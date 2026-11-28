"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// SRF-11, FR-6: changing the timezone moves the due times of every schedule.
export function TimezoneForm({
  timezone,
}: {
  timezone: string
}) {
  const router = useRouter()
  const [value, setValue] = useState(timezone)
  const [status, setStatus] = useState<
    "idle" | "saved" | "failed"
  >("idle")

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        void fetch("/api/v1/account/timezone", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ timezone: value }),
        }).then((r) => {
          setStatus(r.ok ? "saved" : "failed")
          if (r.ok) router.refresh()
        })
      }}
    >
      <Label htmlFor="timezone">Timezone</Label>
      <Input
        id="timezone"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {status === "failed" ? (
        <p role="alert">That timezone is not known.</p>
      ) : null}
      {status === "saved" ? <p>Timezone changed.</p> : null}
      <Button type="submit">Change timezone</Button>
    </form>
  )
}
