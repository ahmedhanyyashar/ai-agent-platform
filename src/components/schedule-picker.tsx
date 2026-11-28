"use client"

import { useEffect, useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import type { Schedule } from "@/lib/contracts"
import { describeSchedule, weekdays } from "@/lib/schedule"

const defaults: Record<Schedule["kind"], Schedule> = {
  manual: { kind: "manual" },
  once: { kind: "once", at: "" },
  daily: { kind: "daily", time: "09:00" },
  weekly: { kind: "weekly", days: [0], time: "09:00" },
  monthly: { kind: "monthly", day: 1, time: "09:00" },
}

type Preview =
  | { ok: true; timezone: string; times: string[] }
  | {
      ok: false
      problems: { field: string; message: string }[]
    }

// SRF-6, PAT-9: choose how often the agent runs, see the sentence it makes
// and the next due times in the account's timezone before saving (FR-33,
// FR-34).
export function SchedulePicker({
  value,
  onChange,
  problems = [],
}: {
  value: Schedule
  onChange: (schedule: Schedule) => void
  problems?: string[]
}) {
  const [preview, setPreview] = useState<Preview | null>(
    null
  )

  useEffect(() => {
    if (value.kind === "manual") return
    const controller = new AbortController()
    void fetch("/api/v1/schedule/due-times", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ schedule: value }),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data: Preview) => setPreview(data))
      .catch(() => {})
    return () => controller.abort()
  }, [value])

  const time = "time" in value ? value.time : ""
  const bad = (field: string) => problems.includes(field)
  const shown = value.kind === "manual" ? null : preview

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-label font-semibold">
        Schedule
      </legend>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="frequency">How often</Label>
        <NativeSelect
          id="frequency"
          value={value.kind}
          onChange={(e) =>
            onChange(
              defaults[e.target.value as Schedule["kind"]]
            )
          }
        >
          <NativeSelectOption value="manual">
            Manual only
          </NativeSelectOption>
          <NativeSelectOption value="once">
            Once
          </NativeSelectOption>
          <NativeSelectOption value="daily">
            Daily
          </NativeSelectOption>
          <NativeSelectOption value="weekly">
            Weekly
          </NativeSelectOption>
          <NativeSelectOption value="monthly">
            Monthly
          </NativeSelectOption>
        </NativeSelect>
      </div>
      {value.kind === "once" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="at">Date and time</Label>
          <Input
            id="at"
            type="datetime-local"
            value={value.at}
            aria-invalid={bad("at")}
            onChange={(e) =>
              onChange({ ...value, at: e.target.value })
            }
          />
        </div>
      ) : null}
      {value.kind === "weekly" ? (
        <div
          role="group"
          aria-label="Days"
          className="flex flex-wrap gap-3"
          data-invalid={bad("days")}
        >
          {weekdays.map((name, day) => (
            <div
              key={name}
              className="flex items-center gap-1.5"
            >
              <Checkbox
                id={`day-${day}`}
                checked={value.days.includes(day)}
                onCheckedChange={(on) =>
                  onChange({
                    ...value,
                    days: on
                      ? [...value.days, day]
                      : value.days.filter((d) => d !== day),
                  })
                }
              />
              <Label htmlFor={`day-${day}`}>{name}</Label>
            </div>
          ))}
        </div>
      ) : null}
      {value.kind === "monthly" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="day">Day of the month</Label>
          <Input
            id="day"
            type="number"
            min={1}
            max={31}
            value={value.day}
            aria-invalid={bad("day")}
            onChange={(e) =>
              onChange({
                ...value,
                day: Number(e.target.value),
              })
            }
          />
        </div>
      ) : null}
      {value.kind !== "manual" && value.kind !== "once" ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="time">Time</Label>
          <Input
            id="time"
            type="time"
            value={time}
            aria-invalid={bad("time")}
            onChange={(e) =>
              onChange({ ...value, time: e.target.value })
            }
          />
        </div>
      ) : null}
      <p>{describeSchedule(value)}</p>
      {shown?.ok ? (
        <div>
          <p className="text-helper text-muted-foreground">
            Next due times ({shown.timezone}):
          </p>
          <ul className="list-disc pl-5">
            {shown.times.map((at) => (
              <li key={at}>
                <time dateTime={at}>
                  {new Date(at).toLocaleString("en-GB", {
                    timeZone: shown.timezone,
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {shown && !shown.ok ? (
        <ul
          role="alert"
          className="text-helper text-destructive"
        >
          {shown.problems.map((p) => (
            <li key={p.field + p.message}>{p.message}</li>
          ))}
        </ul>
      ) : null}
    </fieldset>
  )
}
