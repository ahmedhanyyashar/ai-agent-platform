"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"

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

// SRF-3 and SRF-4: a prompt, one clarification question at a time, then the
// draft for review. Nothing exists outside the session until it is saved.
export function CreateAgent() {
  const router = useRouter()
  const [prompt, setPrompt] = useState("")
  const [session, setSession] = useState<Session | null>(
    null
  )
  const [custom, setCustom] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [apps, setApps] = useState<AppStatus[]>([])
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    if (session?.status !== "draft_ready") return
    void fetch("/api/v1/apps")
      .then((r) => r.json())
      .then((list: AppStatus[]) => setApps(list))
      .catch(() => setApps([]))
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

  if (session?.status === "draft_ready" && session.draft) {
    const { assumptions, unsupportedApps, ...values } =
      session.draft
    const needed = [
      ...new Set(values.skills.map((s) => s.app)),
    ]
    return (
      <section>
        <h1>Review your agent</h1>
        {assumptions.length ? (
          <>
            <h2>Assumptions</h2>
            <ul>
              {assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </>
        ) : null}
        {unsupportedApps.length ? (
          <p role="status">
            Not supported yet: {unsupportedApps.join(", ")}.
          </p>
        ) : null}
        <h2>Required apps</h2>
        <ul>
          {needed.map((app) => {
            const info = apps.find((a) => a.app === app)
            const connected = info?.status === "connected"
            return (
              <li key={app}>
                {info?.name ?? app}:{" "}
                {connected ? "Connected" : "Not connected"}{" "}
                {connected ? null : (
                  <a
                    href={`/api/v1/connections/start?app=${app}`}
                  >
                    Connect {info?.name ?? app}
                  </a>
                )}
              </li>
            )
          })}
        </ul>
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
        {
          answer: text,
        }
      )
    return (
      <section>
        <h1>
          Question {q.number} of at most {q.of}
        </h1>
        <p>{q.text}</p>
        {q.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={busy}
            onClick={() => void send(option)}
          >
            {option}
          </button>
        ))}
        <p>
          <label htmlFor="other">Other</label>
          <input
            id="other"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button
            type="button"
            disabled={busy || !custom.trim()}
            onClick={() => {
              void send(custom.trim())
              setCustom("")
            }}
          >
            Continue
          </button>
        </p>
        {error ? <p role="alert">{error}</p> : null}
      </section>
    )
  }

  if (session?.status === "failed") {
    return (
      <section>
        <h1>Create agent</h1>
        <p role="alert">
          The draft could not be prepared. Your prompt and
          answers are kept.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void call(
              `/api/v1/creation-sessions/${session.id}/retry`
            )
          }
        >
          Retry
        </button>
        <button
          type="button"
          onClick={() => void discard()}
        >
          Discard
        </button>
      </section>
    )
  }

  return (
    <section>
      <h1>Create agent</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void call("/api/v1/creation-sessions", { prompt })
        }}
      >
        <label htmlFor="prompt">
          What should the agent do?
        </label>
        <textarea
          id="prompt"
          value={prompt}
          placeholder="Describe the chore, including when it should run"
          onChange={(e) => setPrompt(e.target.value)}
        />
        <button
          type="submit"
          disabled={busy || !prompt.trim()}
        >
          Continue
        </button>
        {busy ? (
          <button
            type="button"
            onClick={() => abort.current?.abort()}
          >
            Cancel
          </button>
        ) : null}
      </form>
      {busy ? <p role="status">Preparing…</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </section>
  )
}
