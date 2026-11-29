import type {
  Adapter,
  PerformInput,
  PerformOutcome,
} from "../contract"
import { call, failure } from "./http"

const api = "https://slack.com/api"
const channel = /^[CGD][A-Z0-9]{2,}$/

// Slack answers 200 with `ok: false` and an error code; these codes mean the
// credential no longer works.
const invalid = new Set([
  "invalid_auth",
  "token_revoked",
  "token_expired",
  "account_inactive",
  "not_authed",
])

function unwrap(
  body: unknown
):
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; outcome: PerformOutcome } {
  const b = body as { ok?: boolean; error?: string }
  if (b.ok) return { ok: true, body: b as never }
  if (b.error && invalid.has(b.error)) {
    return { ok: false, outcome: failure("Slack", 401) }
  }
  return {
    ok: false,
    outcome: failure(
      "Slack",
      b.error === "ratelimited" ? 429 : 400
    ),
  }
}

async function perform(
  input: PerformInput
): Promise<PerformOutcome> {
  const refuse = (reason: string): PerformOutcome => ({
    status: "refused",
    reason,
  })
  if (input.action === "list_channels") {
    const got = await call(
      "Slack",
      input,
      `${api}/conversations.list?limit=100&exclude_archived=true`,
      { method: "GET" }
    )
    const slack = got.ok ? unwrap(got.body) : got
    if (!slack.ok) return slack.outcome
    const channels = (slack.body.channels ?? []) as {
      id: string
      name: string
    }[]
    return {
      status: "performed",
      result: channels.map((c) => ({
        id: c.id,
        name: c.name,
      })),
    }
  }
  const id = String(input.arguments.channel ?? "")
  if (
    ["read_channel_messages", "post_message"].includes(
      input.action
    ) &&
    !channel.test(id)
  ) {
    return refuse("name the channel by its id")
  }
  if (input.action === "read_channel_messages") {
    const got = await call(
      "Slack",
      input,
      `${api}/conversations.history?limit=30&channel=${id}`,
      { method: "GET" }
    )
    const slack = got.ok ? unwrap(got.body) : got
    if (!slack.ok) return slack.outcome
    const messages = (slack.body.messages ?? []) as {
      user?: string
      text?: string
      ts: string
    }[]
    return {
      status: "performed",
      result: messages.map((m) => ({
        author: m.user,
        text: m.text,
        at: m.ts,
      })),
    }
  }
  if (input.action === "post_message") {
    const text = String(input.arguments.text ?? "")
    if (!text) return refuse("a message needs text")
    const got = await call(
      "Slack",
      input,
      `${api}/chat.postMessage`,
      { method: "POST", body: { channel: id, text } }
    )
    const slack = got.ok ? unwrap(got.body) : got
    if (!slack.ok) return slack.outcome
    return {
      status: "performed",
      result: { at: slack.body.ts },
    }
  }
  return refuse(`unknown action ${input.action}`)
}

const scopes: Record<string, string[]> = {
  "channel.read": ["channels:read", "channels:history"],
  "channel.write": ["chat:write"],
}

export function slackAdapter(credentials: {
  clientId: string
  clientSecret: string
}): Adapter {
  return {
    app: "slack",
    name: "Slack",
    actions: [
      {
        id: "list_channels",
        description: "List the public channels",
        kind: "read",
        permission: "channel.read",
      },
      {
        id: "read_channel_messages",
        description:
          "Read the latest messages of a channel",
        kind: "read",
        permission: "channel.read",
      },
      {
        id: "post_message",
        description: "Post a message to a channel",
        kind: "write",
        permission: "channel.write",
      },
    ],
    requiresCredential: true,
    perform,
    scopesFor: (permission) => scopes[permission] ?? [],
    authorization: {
      authorizeUrl({ redirectUri, state, scopes }) {
        const url = new URL(
          "https://slack.com/oauth/v2/authorize"
        )
        url.search = new URLSearchParams({
          client_id: credentials.clientId,
          redirect_uri: redirectUri,
          state,
          scope: scopes.join(","),
        }).toString()
        return url
      },
      async exchange({ code, redirectUri, fetch }) {
        const response = await fetch(
          `${api}/oauth.v2.access`,
          {
            method: "POST",
            headers: {
              "content-type":
                "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              client_id: credentials.clientId,
              client_secret: credentials.clientSecret,
              code,
              redirect_uri: redirectUri,
            }),
          }
        )
        const body = (await response.json()) as {
          ok?: boolean
          access_token?: string
          scope?: string
        }
        if (
          !response.ok ||
          !body.ok ||
          !body.access_token
        ) {
          throw new Error("the app refused the code")
        }
        return {
          credential: body.access_token,
          granted: (body.scope ?? "")
            .split(",")
            .filter(Boolean),
        }
      },
    },
  }
}
