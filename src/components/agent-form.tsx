import type { Route } from "next"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { PendingIcon } from "@/components/action-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useHydrated } from "@/hooks/use-hydrated"
import { usePendingAction } from "@/hooks/use-pending-action"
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

type TextField = keyof Omit<
  AgentValues,
  "skills" | "schedule"
>
const textFields: TextField[] = [
  "name",
  "description",
  "objective",
  "instructions",
  "outputFormat",
]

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

// The fields of an agent, for a draft under review and for editing a
// saved agent. A save with an empty required field marks the field
// and moves focus to it; leaving with unsaved changes asks first
//.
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
  const hydrated = useHydrated()
  const [values, setValues] = useState(initial)
  const [invalid, setInvalid] = useState<string[]>([])
  const [refused, setRefused] = useState<string[] | null>(
    null
  )
  const [scheduleError, setScheduleError] = useState<
    string | null
  >(null)
  const { run, busy, spinner } = usePendingAction()
  const form = useRef<HTMLFormElement>(null)
  const router = useRouter()

  // Values typed before hydration are in the fields but not in the state:
  // take them into the state once, so React does not put the fields back.
  useEffect(() => {
    const elements = form.current?.elements
    if (!elements) return
    // read now: React puts the fields back before a queued update runs
    const typed: Partial<Record<TextField, string>> = {}
    for (const name of textFields) {
      const element = elements.namedItem(name)
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
      )
        typed[name] = element.value
    }
    setValues((current) => ({ ...current, ...typed }))
  }, [])
  const [leaving, setLeaving] = useState<string | null>(
    null
  )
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

  // A link to another page of the app asks in a dialog first
  useEffect(() => {
    if (!dirty) return
    const intercept = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const link = (event.target as Element).closest("a")
      if (
        !link ||
        link.target ||
        link.hasAttribute("download")
      )
        return
      const url = new URL(link.href, window.location.href)
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname
      )
        return
      event.preventDefault()
      event.stopPropagation()
      setLeaving(url.pathname + url.search)
    }
    document.addEventListener("click", intercept, true)
    return () =>
      document.removeEventListener("click", intercept, true)
  }, [dirty])

  useEffect(() => {
    if (refused) focusFirst(refused)
  }, [refused])

  function focusFirst(fields: string[]) {
    const first = fields[0]
    if (first) {
      const target =
        form.current?.querySelector<HTMLElement>(
          `[name="${first}"]`
        )
      // the schedule is a group: focus the input it marked
      const inner =
        first === "schedule"
          ? target?.querySelector<HTMLElement>(
              '[aria-invalid="true"]'
            )
          : null
      ;(inner ?? target)?.focus()
    }
  }

  async function submit(
    event: React.SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault()
    const empty = required.filter((f) => !values[f].trim())
    if (empty.length) {
      setInvalid(empty)
      focusFirst(empty)
      return
    }
    setInvalid([])
    setScheduleError(null)
    await run(async () => {
      const result = await onSubmit(values)
      if (result?.fields?.length) {
        setInvalid(result.fields)
        // the schedule's message shows beside it, not in a toast
        if (result.fields.includes("schedule"))
          setScheduleError(result.message ?? null)
        // focus once the marked inputs have rendered
        setRefused(result.fields)
      }
      if (
        result?.message &&
        !result.fields?.includes("schedule")
      )
        toast.error(result.message)
      else if (!result?.fields?.length)
        toast.success("Saved")
    })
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
      <Field data-invalid={bad}>
        <FieldLabel htmlFor={name}>
          {labels[name]}
        </FieldLabel>
        {multiline ? (
          <Textarea {...props} />
        ) : (
          <Input {...props} />
        )}
        {bad ? (
          <FieldError id={`${name}-error`}>
            {labels[name]} is required.
          </FieldError>
        ) : null}
      </Field>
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
        error={scheduleError ?? undefined}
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
      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={!hydrated || busy}
          aria-busy={busy}
        >
          <PendingIcon show={spinner} />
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
      <AlertDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (!open) setLeaving(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Leave without saving?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your changes to this agent are not saved and
              will be lost if you leave.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              Keep editing
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const target = leaving
                setLeaving(null)
                if (target) router.push(target as Route)
              }}
            >
              Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
