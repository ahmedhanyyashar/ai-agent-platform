"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { PendingIcon } from "@/components/action-button"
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
import { useHydrated } from "@/hooks/use-hydrated"
import { usePendingAction } from "@/hooks/use-pending-action"

const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")]

// Changing the timezone moves the due times of every
// schedule; the zone is picked from a searchable list.
export function TimezoneForm({
  timezone,
}: {
  timezone: string
}) {
  const router = useRouter()
  const hydrated = useHydrated()
  const [value, setValue] = useState(timezone)
  const { run, busy, spinner } = usePendingAction()
  const [status, setStatus] = useState<
    "idle" | "saved" | "failed"
  >("idle")

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        void run(async () => {
          const r = await fetch(
            "/api/v1/account/timezone",
            {
              method: "PUT",
              headers: {
                "content-type": "application/json",
              },
              body: JSON.stringify({ timezone: value }),
            }
          )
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
        <Button
          type="submit"
          disabled={!hydrated || busy}
          aria-busy={busy}
        >
          <PendingIcon show={spinner} />
          Change timezone
        </Button>
      </div>
    </form>
  )
}
