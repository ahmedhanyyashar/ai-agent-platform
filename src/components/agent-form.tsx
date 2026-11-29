import { useEffect, useRef, useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { Schedule } from "@/lib/contracts"

import { SchedulePicker } from "./schedule-picker"

export type AgentValues = {
  name: string
  description: string
  objective: string
  instructions: string
  outputFormat: string
  schedule: Schedule
  skills: { app: string; actions: string[] }[]
}

export type SubmitResult = {
  fields?: string[]
  message?: string
} | void

const required = [
  "name",
  "objective",
  "instructions",
  "outputFormat",
] as const

const labels: Record<string, string> = {
  name: "Name",
  description: "Description",
  objective: "Objective",
  instructions: "Instructions",
  outputFormat: "Output format",
}

// The fields of an agent, for a draft under review (SRF-4) and for editing a
// saved agent (SRF-6). A save with an empty required field marks the field
// and moves focus to it (FR-21); leaving with unsaved changes asks first
// (PAT-3).
export function AgentForm({
  initial,
  submitLabel,
  onSubmit,
  onDiscard,
}: {
  initial: AgentValues
  submitLabel: string
  onSubmit: (values: AgentValues) => Promise<SubmitResult>
  onDiscard?: () => void
}) {
  const [values, setValues] = useState(initial)
  const [invalid, setInvalid] = useState<string[]>([])
  const [message, setMessage] = useState<string | null>(
    null
  )
  const [saving, setSaving] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const dirty =
    JSON.stringify(values) !== JSON.stringify(initial)

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) =>
      event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () =>
      window.removeEventListener("beforeunload", warn)
  }, [dirty])

  function focusFirst(fields: string[]) {
    const first = fields[0]
    if (first) {
      form.current
        ?.querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus()
    }
  }

  async function submit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault()
    const empty = required.filter((f) => !values[f].trim())
    if (empty.length) {
      setInvalid(empty)
      setMessage(null)
      focusFirst(empty)
      return
    }
    setSaving(true)
    setInvalid([])
    setMessage(null)
    const result = await onSubmit(values)
    setSaving(false)
    if (result?.fields?.length) {
      setInvalid(result.fields)
      focusFirst(result.fields)
    }
    if (result?.message) setMessage(result.message)
  }

  const field = (
    name: keyof Omit<AgentValues, "skills" | "schedule">,
    multiline = false
  ) => {
    const bad = invalid.includes(name)
    const props = {
      id: name,
      name,
      value: values[name],
      "aria-invalid": bad,
      "aria-describedby": bad ? `${name}-error` : undefined,
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement
        >
      ) => setValues({ ...values, [name]: e.target.value }),
    }
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={name}>{labels[name]}</Label>
        {multiline ? (
          <Textarea {...props} />
        ) : (
          <Input {...props} />
        )}
        {bad ? (
          <p
            id={`${name}-error`}
            role="alert"
            className="text-helper text-destructive"
          >
            {labels[name]} is required.
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <form
      ref={form}
      onSubmit={(e) => void submit(e)}
      noValidate
      className="flex flex-col gap-4"
    >
      {field("name")}
      {field("description")}
      {field("objective", true)}
      {field("instructions", true)}
      {field("outputFormat", true)}
      <SchedulePicker
        value={values.schedule}
        onChange={(schedule) =>
          setValues({ ...values, schedule })
        }
        problems={invalid}
      />
      <h3>Skills</h3>
      <ul className="flex flex-col gap-2">
        {values.skills.map((skill) => (
          <li
            key={skill.app}
            className="flex items-center justify-between gap-2"
          >
            <span>
              {skill.app}:{" "}
              {skill.actions
                .map((a) => a.replaceAll("_", " "))
                .join(", ")}
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setValues({
                  ...values,
                  skills: values.skills.filter(
                    (s) => s.app !== skill.app
                  ),
                })
              }
            >
              Remove {skill.app}
            </Button>
          </li>
        ))}
      </ul>
      {message ? (
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {submitLabel}
        </Button>
        {onDiscard ? (
          <Button
            type="button"
            variant="outline"
            onClick={onDiscard}
          >
            Discard
          </Button>
        ) : null}
      </div>
    </form>
  )
}
