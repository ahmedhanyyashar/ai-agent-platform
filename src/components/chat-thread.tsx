"use client"

import { useEffect, useState } from "react"

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Message = {
  id: string
  role: "user" | "agent"
  content: string
}

const examples = [
  "What did your last run do?",
  "What is your objective?",
  "Why did the last run fail?",
]

// SRF-7: the thread of an agent. Chat only reads from apps (PAT-10), and
// says so; a failed send keeps the text so it can be retried.
export function ChatThread({
  agentId,
}: {
  agentId: string
}) {
  const [messages, setMessages] = useState<
    Message[] | null
  >(null)
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    void fetch(`/api/v1/agents/${agentId}/chat`)
      .then((r) => r.json())
      .then((thread: { messages: Message[] }) =>
        setMessages(thread.messages)
      )
      .catch(() => setMessages([]))
  }, [agentId])

  async function send(message: string) {
    if (!message.trim()) return
    setBusy(true)
    setError(null)
    setNotice(null)
    setMessages((m) => [
      ...(m ?? []),
      {
        id: `local-${Date.now()}`,
        role: "user",
        content: message,
      },
    ])
    const response = await fetch(
      `/api/v1/agents/${agentId}/chat`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message }),
      }
    )
    setBusy(false)
    if (response.status === 202) {
      setNotice(
        "Still reading from your apps. The answer will appear in this thread; reload the page to see it."
      )
      setText("")
    } else if (response.ok) {
      const { reply } = (await response.json()) as {
        reply: string
      }
      setMessages((m) => [
        ...(m ?? []),
        {
          id: `reply-${Date.now()}`,
          role: "agent",
          content: reply,
        },
      ])
      setText("")
    } else {
      const body = (await response.json()) as {
        message?: string
      }
      setError(
        body.message ?? "The message could not be answered."
      )
      setText(message)
      setMessages((m) => (m ?? []).slice(0, -1))
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Chat only reads from your apps. To have the agent
        act, use Run now on the agent page.
      </p>
      {messages === null ? (
        <p role="status">Loading messages</p>
      ) : messages.length === 0 ? (
        <div className="flex flex-col gap-2">
          <p>Ask the agent about its work, for example:</p>
          <ul className="flex flex-wrap gap-2">
            {examples.map((q) => (
              <li key={q}>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void send(q)}
                >
                  {q}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ol
          className="flex flex-col gap-2"
          aria-live="polite"
        >
          {messages.map((m) => (
            <li key={m.id}>
              <strong>
                {m.role === "user" ? "You" : "Agent"}:
              </strong>{" "}
              {m.content}
            </li>
          ))}
        </ol>
      )}
      {notice ? (
        <Alert role="status">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void send(text)
        }}
      >
        <Label htmlFor="chat-message">Message</Label>
        <Input
          id="chat-message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button
          type="submit"
          disabled={busy || !text.trim()}
        >
          {error ? "Retry" : "Send"}
        </Button>
      </form>
    </section>
  )
}
