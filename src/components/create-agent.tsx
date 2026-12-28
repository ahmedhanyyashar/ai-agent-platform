"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Label } from "@/components/ui/label"
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { useHydrated } from "@/hooks/use-hydrated"
import { track } from "@/lib/analytics"
import { templates } from "@/modules/creation/templates"

import { AgentForm, type AgentValues } from "./agent-form"

type Session = {
  id: string
  status:
    | "clarifying"
    | "generating"
    | "draft_ready"
    | "failed"
    | "saved"
  question?: {
    text: string
    options: string[]
    number: number
    of: number
  }
  draft?: AgentValues & {
    assumptions: string[]
    unsupportedApps: string[]
  }
}

type AppStatus = {
  app: string
  name: string
  status: string
}

// A prompt, one clarification question at a time, then the
// draft for review. Nothing exists outside the session until it is saved.
export function CreateAgent({
  agentLimit = null,
}: {
  // the agents quota when it is already used, else null
  agentLimit?: number | null
}) {
  const router = useRouter()
  const [prompt, setPrompt] = useState("")
  const [session, setSession] = useState<Session | null>(
    null
  )
  const [custom, setCustom] = useState("")
  const [choice, setChoice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const hydrated = useHydrated()
  const [apps, setApps] = useState<AppStatus[]>([])
  const abort = useRef<AbortController | null>(null)
  const promptField = useRef<HTMLTextAreaElement>(null)

  // A value typed before hydration is in the field but not in the state:
  // take it into the state once, so React does not put the field back.
  useEffect(() => {
    const typed = promptField.current?.value
    if (typed) setPrompt(typed)
  }, [])

  useEffect(() => {
    if (session?.status !== "draft_ready") return
    // a failed fetch keeps the apps already shown
    void fetch("/api/v1/apps")
      .then((r) =>
        r.ok
          ? r.json()
          : Promise.reject(new Error(String(r.status)))
      )
      .then((list: AppStatus[]) => setApps(list))
      .catch(() => {})
  }, [session?.status])

  async function call(path: string, body?: unknown) {
    setBusy(true)
    setError(null)
    abort.current = new AbortController()
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body ?? {}),
        signal: abort.current.signal,
      })
      const data = (await response.json()) as Session & {
        message?: string
      }
      if (!response.ok) {
        setError(data.message ?? "That did not work.")
        return null
      }
      setSession(data)
      return data
    } catch {
      return null
    } finally {
      setBusy(false)
    }
  }

  async function discard() {
    if (session) {
      await fetch(
        `/api/v1/creation-sessions/${session.id}`,
        {
          method: "DELETE",
        }
      )
    }
    router.push("/agents")
  }

  const failure = error ? (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null

  if (session?.status === "draft_ready" && session.draft) {
    const { assumptions, unsupportedApps, ...values } =
      session.draft
    const needed = [
      ...new Set(values.skills.map((s) => s.app)),
    ]
    return (
      <section className="flex flex-col gap-6">
        <h1>Review your agent</h1>
        {assumptions.length ? (
          <section className="flex flex-col gap-2">
            <h2 className="text-xs text-muted-foreground">
              Assumptions
            </h2>
            <ul className="list-disc pl-5">
              {assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {unsupportedApps.length ? (
          <Alert role="status">
            <AlertDescription>
              Not supported yet:{" "}
              {unsupportedApps.join(", ")}.
            </AlertDescription>
          </Alert>
        ) : null}
        <section className="flex flex-col gap-2">
          <h2 className="text-xs text-muted-foreground">
            Required apps
          </h2>
          <ItemGroup className="gap-2">
            {needed.map((app) => {
              const info = apps.find((a) => a.app === app)
              const connected = info?.status === "connected"
              return (
                <Item key={app} variant="outline">
                  <ItemContent>
                    <ItemTitle>
                      {info?.name ?? app}
                      <Badge
                        variant={
                          connected ? "success" : "warning"
                        }
                      >
                        {connected
                          ? "Connected"
                          : "Not connected"}
                      </Badge>
                    </ItemTitle>
                  </ItemContent>
                  {connected ? null : (
                    <ItemActions>
                      <Button asChild variant="outline">
                        <a
                          href={`/api/v1/connections/start?app=${app}`}
                        >
                          Connect {info?.name ?? app}
                        </a>
                      </Button>
                    </ItemActions>
                  )}
                </Item>
              )
            })}
          </ItemGroup>
        </section>
        <AgentForm
          initial={values}
          submitLabel="Save agent"
          onDiscard={() => void discard()}
          onSubmit={async (edited) => {
            const response = await fetch(
              `/api/v1/creation-sessions/${session.id}/save`,
              {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                },
                body: JSON.stringify(edited),
              }
            )
            const data = (await response.json()) as {
              id?: string
              message?: string
              details?: { fields?: string[] }
            }
            if (response.ok && data.id) {
              track("agent_save")
              router.push(`/agents/${data.id}`)
              return
            }
            return {
              fields: data.details?.fields,
              message: data.message,
            }
          }}
        />
      </section>
    )
  }

  if (
    session?.status === "clarifying" &&
    session.question
  ) {
    const q = session.question
    const send = (text: string) =>
      call(
        `/api/v1/creation-sessions/${session.id}/answers`,
        { answer: text }
      )
    return (
      <section className="flex flex-col gap-4">
        <h1>
          Question {q.number} of at most {q.of}
        </h1>
        <p>{q.text}</p>
        <RadioGroup
          value={choice}
          onValueChange={setChoice}
          aria-label={q.text}
        >
          {q.options.map((option) => (
            <Field key={option} orientation="horizontal">
              <RadioGroupItem
                id={`option-${option}`}
                value={option}
              />
              <FieldLabel htmlFor={`option-${option}`}>
                {option}
              </FieldLabel>
            </Field>
          ))}
          <Field orientation="horizontal">
            <RadioGroupItem id="option-other" value="" />
            <FieldLabel htmlFor="option-other">
              Something else
            </FieldLabel>
          </Field>
        </RadioGroup>
        {choice === "" ? (
          <Field>
            <FieldLabel htmlFor="other">Other</FieldLabel>
            <Input
              id="other"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
          </Field>
        ) : null}
        <div>
          <Button
            type="button"
            disabled={
              busy ||
              (choice === ""
                ? !custom.trim()
                : choice === null)
            }
            onClick={() => {
              const answer =
                choice === "" ? custom.trim() : choice
              if (answer === null) return
              void send(answer)
              setCustom("")
              setChoice(null)
            }}
          >
            Continue
          </Button>
        </div>
        {failure}
      </section>
    )
  }

  if (session?.status === "failed") {
    return (
      <section className="flex flex-col gap-4">
        <h1>Create agent</h1>
        <Alert variant="destructive">
          <AlertDescription>
            The draft could not be prepared. Your prompt and
            answers are kept.
          </AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              void call(
                `/api/v1/creation-sessions/${session.id}/retry`
              )
            }
          >
            Retry
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void discard()}
          >
            Discard
          </Button>
        </div>
      </section>
    )
  }

  if (agentLimit !== null) {
    return (
      <section className="flex flex-col gap-4">
        <h1>Create agent</h1>
        <Alert variant="warning">
          <AlertDescription>
            The agents quota is {agentLimit}. Delete an
            agent to create another.
          </AlertDescription>
        </Alert>
        <div>
          <Button asChild>
            <Link href="/agents">Go to your agents</Link>
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <h1>Create agent</h1>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          track("agent_create_submit")
          void call("/api/v1/creation-sessions", { prompt })
        }}
      >
        <Label htmlFor="prompt">
          What should the agent do?
        </Label>
        <Textarea
          id="prompt"
          data-tour="describe"
          ref={promptField}
          value={prompt}
          placeholder="Describe the chore, including when it should run"
          onChange={(e) => setPrompt(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Example: Summarize my inbox every morning
        </p>
        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={!hydrated || busy || !prompt.trim()}
          >
            Continue
          </Button>
          {busy ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => abort.current?.abort()}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
      <div className="flex flex-col gap-2">
        <h2>Start from a template</h2>
        <div className="flex flex-wrap gap-2">
          {templates.map((template) => (
            <Button
              key={template.id}
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setPrompt(template.prompt)
                document.getElementById("prompt")?.focus()
              }}
            >
              {template.name}
            </Button>
          ))}
        </div>
      </div>
      {busy ? (
        <p
          role="status"
          className="flex items-center gap-2 text-muted-foreground"
        >
          <Spinner />
          Preparing…
        </p>
      ) : null}
      {failure}
    </section>
  )
}
