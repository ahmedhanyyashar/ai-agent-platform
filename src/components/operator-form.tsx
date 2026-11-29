"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// SRF-13: an operator action that asks for its fields (a reason at least)
// and posts them as JSON.
export function OperatorForm({
  endpoint,
  fields,
  submit,
  fixed = {},
}: {
  endpoint: string
  fields: { name: string; label: string }[]
  submit: string
  fixed?: Record<string, unknown>
}) {
  const router = useRouter()
  const [failure, setFailure] = useState<string | null>(
    null
  )

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const body = {
          ...fixed,
          ...Object.fromEntries(
            fields.map((f) => [f.name, data.get(f.name)])
          ),
        }
        void fetch(endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }).then(async (r) => {
          if (r.ok) {
            setFailure(null)
            router.refresh()
          } else {
            const error = (await r
              .json()
              .catch(() => null)) as {
              message?: string
            } | null
            setFailure(
              error?.message ?? "That did not work."
            )
          }
        })
      }}
    >
      {fields.map((f) => (
        <div key={f.name} className="flex flex-col gap-1">
          <Label htmlFor={`${endpoint}-${f.name}`}>
            {f.label}
          </Label>
          <Input
            id={`${endpoint}-${f.name}`}
            name={f.name}
          />
        </div>
      ))}
      {failure ? <p role="alert">{failure}</p> : null}
      <Button type="submit">{submit}</Button>
    </form>
  )
}
