"use client"

import { useEffect, useRef, useState } from "react"

export type AgentValues = {
  name: string
  description: string
  objective: string
  instructions: string
  outputFormat: string
  schedule: string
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
  schedule: "Schedule",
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

  async function submit(event: React.FormEvent) {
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
    name: keyof Omit<AgentValues, "skills">,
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
      <p>
        <label htmlFor={name}>{labels[name]}</label>
        {multiline ? (
          <textarea {...props} />
        ) : (
          <input {...props} />
        )}
        {bad ? (
          <span id={`${name}-error`} role="alert">
            {labels[name]} is required.
          </span>
        ) : null}
      </p>
    )
  }

  return (
    <form
      ref={form}
      onSubmit={(e) => void submit(e)}
      noValidate
    >
      {field("name")}
      {field("description")}
      {field("objective", true)}
      {field("instructions", true)}
      {field("outputFormat", true)}
      {field("schedule")}
      <h3>Skills</h3>
      <ul>
        {values.skills.map((skill) => (
          <li key={skill.app}>
            {skill.app}: {skill.actions.join(", ")}{" "}
            <button
              type="button"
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
            </button>
          </li>
        ))}
      </ul>
      {message ? <p role="alert">{message}</p> : null}
      <button type="submit" disabled={saving}>
        {submitLabel}
      </button>
      {onDiscard ? (
        <button type="button" onClick={onDiscard}>
          Discard
        </button>
      ) : null}
    </form>
  )
}
