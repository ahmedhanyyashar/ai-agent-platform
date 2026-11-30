"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"

const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")]

// DS-26, SRF-11, FR-6: changing the timezone moves the due times of every
// schedule; the zone is picked from a searchable list.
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
      className="flex flex-col gap-3"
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
      <Field>
        <FieldLabel htmlFor="timezone">Timezone</FieldLabel>
        <Combobox
          items={zones}
          value={value}
          onValueChange={(next) => next && setValue(next)}
        >
          <ComboboxInput id="timezone" />
          <ComboboxContent>
            <ComboboxEmpty>
              No timezone found.
            </ComboboxEmpty>
            <ComboboxList>
              {(zone: string) => (
                <ComboboxItem key={zone} value={zone}>
                  {zone}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription>
          Schedules run at their times in this zone.
        </FieldDescription>
        {status === "failed" ? (
          <FieldError>
            That timezone is not known.
          </FieldError>
        ) : null}
        {status === "saved" ? (
          <FieldDescription role="status">
            Timezone changed.
          </FieldDescription>
        ) : null}
      </Field>
      <div>
        <Button type="submit">Change timezone</Button>
      </div>
    </form>
  )
}
