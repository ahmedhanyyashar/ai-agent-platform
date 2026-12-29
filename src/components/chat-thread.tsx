"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { useEffect, useMemo, useRef, useState } from "react"

import { AgentMark } from "@/components/agent-mark"
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert"
import {
  Bubble,
  BubbleContent,
} from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Marker, MarkerIcon } from "@/components/ui/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageGroup,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Spinner } from "@/components/ui/spinner"
import { useHydrated } from "@/hooks/use-hydrated"

const examples = [
  "What did your last run do?",
  "What is your objective?",
  "Why did the last run fail?",
]

// The service answers a failed request with a JSON body naming the problem.
function problemOf(error: Error) {
  try {
    const body = JSON.parse(error.message) as {
      message?: string
    }
    return body.message ?? error.message
  } catch {
    return error.message
  }
}

// The thread of an agent, the answer streaming in as it is written.
// Chat only reads from apps, and says so; a failed send keeps the
// text so it can be retried.
export function ChatThread({
  agentId,
}: {
  agentId: string
}) {
  const hydrated = useHydrated()
  const [loaded, setLoaded] = useState(false)
  const [text, setText] = useState("")
  const [sent, setSent] = useState("")
  const messageField = useRef<HTMLInputElement>(null)

  // A value typed before hydration is in the field but not in the state:
  // take it into the state once, so React does not put the field back.
  useEffect(() => {
    const typed = messageField.current?.value
    if (typed) setText(typed)
  }, [])
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `/api/v1/agents/${agentId}/chat`,
      }),
    [agentId]
  )
  const {
    messages,
    setMessages,
    sendMessage,
    status,
    error,
  } = useChat({
    transport,
    onError: () => {
      // the failed question leaves the thread and returns to the field
      setMessages((m) => m.slice(0, -1))
      setText(sent)
    },
  })
  const busy =
    status === "submitted" || status === "streaming"

  useEffect(() => {
    // a failed fetch keeps the messages already shown
    void fetch(`/api/v1/agents/${agentId}/chat`)
      .then((r) =>
        r.ok
          ? r.json()
          : Promise.reject(new Error(String(r.status)))
      )
      .then(
        (thread: {
          messages: {
            id: string
            role: "user" | "agent"
            content: string
          }[]
        }) =>
          setMessages(
            thread.messages.map((m) => ({
              id: m.id,
              role:
                m.role === "user" ? "user" : "assistant",
              parts: [{ type: "text", text: m.content }],
            }))
          )
      )
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [agentId, setMessages])

  function send(message: string) {
    if (!message.trim() || busy) return
    setSent(message)
    setText("")
    void sendMessage({ text: message })
  }

  return (
    <section className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Chat only reads from your apps. To have the agent
        act, use Run now on the agent page.
      </p>
      {!loaded ? (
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
                  onClick={() => send(q)}
                >
                  {q}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <MessageScrollerProvider>
          <MessageScroller className="h-[60vh] max-h-[32rem]">
            <MessageScrollerViewport aria-live="polite">
              <MessageScrollerContent>
                <MessageGroup>
                  {messages.map((m) => {
                    const mine = m.role === "user"
                    return (
                      <MessageScrollerItem key={m.id}>
                        <Message
                          align={mine ? "end" : "start"}
                        >
                          {mine ? null : (
                            <MessageAvatar>
                              <AgentMark />
                            </MessageAvatar>
                          )}
                          <MessageContent>
                            <Bubble
                              align={mine ? "end" : "start"}
                              variant={
                                mine ? "tinted" : "outline"
                              }
                            >
                              <BubbleContent>
                                <span className="sr-only">
                                  {mine
                                    ? "You: "
                                    : "Agent: "}
                                </span>
                                <span className="whitespace-pre-wrap">
                                  {m.parts
                                    .map((p) =>
                                      p.type === "text"
                                        ? p.text
                                        : ""
                                    )
                                    .join("")}
                                </span>
                              </BubbleContent>
                            </Bubble>
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    )
                  })}
                  {status === "submitted" ? (
                    <Marker>
                      <MarkerIcon>
                        <Spinner />
                      </MarkerIcon>
                      The agent is typing
                    </Marker>
                  ) : null}
                </MessageGroup>
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>
      )}
      {error ? (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {problemOf(error) ||
              "The message could not be answered."}
          </AlertDescription>
        </Alert>
      ) : null}
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send(text)
        }}
      >
        <Label htmlFor="chat-message">Message</Label>
        <Input
          id="chat-message"
          ref={messageField}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div>
          <Button
            type="submit"
            disabled={!hydrated || busy || !text.trim()}
          >
            {error ? "Retry" : "Send"}
          </Button>
        </div>
      </form>
    </section>
  )
}
