"use client"

import { useEffect, useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import type { Schedule } from "@/lib/contracts"
import { describeSchedule, weekdays } from "@/lib/schedule"
import { formatTime } from "@/lib/time"

const defaults: Record<Schedule["kind"], Schedule> = {
  manual: { kind: "manual" },
  once: { kind: "once", at: "" },
  daily: { kind: "daily", time: "09:00" },
  weekly: { kind: "weekly", days: [0], time: "09:00" },
  monthly: { kind: "monthly", day: 1, time: "09:00" },
}

const frequencies = [
  ["manual", "Manual only"],
  ["once", "Once"],
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
] as const

type Preview =
  | { ok: true; timezone: string; times: string[] }
  | {
      ok: false
      problems: { field: string; message: string }[]
    }

// Choose how often the agent runs, see the sentence it makes
// and the next due times in the account's timezone before saving.
export function SchedulePicker({
  value,
  onChange,
  problems = [],
  error,
}: {
  value: Schedule
  onChange: (schedule: Schedule) => void
  problems?: string[]
  error?: string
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
      .then((r) =>
        r.ok
          ? r.json()
          : Promise.reject(new Error(String(r.status)))
      )
      .then((data: Preview) => setPreview(data))
      .catch(() => {})
    return () => controller.abort()
  }, [value])

  const time = "time" in value ? value.time : ""
  // a refused schedule marks the inputs that hold it
  const bad = (field: string) =>
    problems.includes(field) ||
    problems.includes("schedule")
  const shown = value.kind === "manual" ? null : preview

  return (
    <fieldset
      name="schedule"
      tabIndex={-1}
      aria-describedby={
        error ? "schedule-error" : undefined
      }
      className="flex flex-col gap-3"
    >
      <legend className="text-sm font-semibold">
        Schedule
      </legend>
      <Field>
        <FieldLabel id="frequency-label">
          How often
        </FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          aria-labelledby="frequency-label"
          value={value.kind}
          onValueChange={(kind) => {
            if (kind)
              onChange(defaults[kind as Schedule["kind"]])
          }}
          className="flex-wrap"
        >
          {frequencies.map(([kind, label]) => (
            <ToggleGroupItem key={kind} value={kind}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      {value.kind === "once" ? (
        <Field>
          <FieldLabel htmlFor="at">
            Date and time
          </FieldLabel>
          <Input
            id="at"
            type="datetime-local"
            value={value.at}
            aria-invalid={bad("at")}
            onChange={(e) =>
              onChange({ ...value, at: e.target.value })
            }
          />
        </Field>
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
              <FieldLabel htmlFor={`day-${day}`}>
                {name}
              </FieldLabel>
            </div>
          ))}
        </div>
      ) : null}
      {value.kind === "monthly" ? (
        <Field>
          <FieldLabel htmlFor="day">
            Day of the month
          </FieldLabel>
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
        </Field>
      ) : null}
      {value.kind !== "manual" && value.kind !== "once" ? (
        <Field>
          <FieldLabel htmlFor="time">Time</FieldLabel>
          <Input
            id="time"
            type="time"
            value={time}
            aria-invalid={bad("time")}
            onChange={(e) =>
              onChange({ ...value, time: e.target.value })
            }
          />
        </Field>
      ) : null}
      <p>{describeSchedule(value)}</p>
      {shown?.ok ? (
        <div>
          <p className="text-xs text-muted-foreground">
            Next due times ({shown.timezone}):
          </p>
          <ul className="list-disc pl-5">
            {shown.times.map((at) => (
              <li key={at}>
                <time dateTime={at}>
                  {formatTime(at, shown.timezone)}
                </time>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {error ? (
        <p
          id="schedule-error"
          role="alert"
          className="text-xs text-danger"
        >
          {error}
        </p>
      ) : null}
      {shown && !shown.ok ? (
        <ul role="alert" className="text-xs text-danger">
          {shown.problems.map((p) => (
            <li key={p.field + p.message}>{p.message}</li>
          ))}
        </ul>
      ) : null}
    </fieldset>
  )
}
