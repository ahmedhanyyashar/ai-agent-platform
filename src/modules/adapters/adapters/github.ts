import type {
  Adapter,
  PerformInput,
  PerformOutcome,
} from "../contract"

const api = "https://api.github.com"
const repository = /^[\w.-]+\/[\w.-]+$/

// Maps GitHub's answers to the outcomes the platform knows (IF-2): a
// rejected credential is an invalid connection, a refusal or missing item
// is the app's error, an outage is a platform service failure.
function failure(status: number): PerformOutcome {
  if (status === 401) {
    return {
      status: "failed",
      reason: "connection_invalid",
      message: "GitHub no longer accepts the connection.",
    }
  }
  if (status >= 500 || status === 429) {
    return {
      status: "failed",
      reason: "service_error",
      message: "GitHub is not answering right now.",
    }
  }
  return {
    status: "failed",
    reason: "app_error",
    message: `GitHub refused the request (${status}).`,
  }
}

async function call(
  input: PerformInput,
  path: string,
  init: { method: string; body?: unknown }
): Promise<
  | { ok: true; body: unknown }
  | { ok: false; outcome: PerformOutcome }
> {
  try {
    const response = await input.fetch(`${api}${path}`, {
      method: init.method,
      headers: {
        accept: "application/vnd.github+json",
        "content-type": "application/json",
        ...(input.credential
          ? { authorization: `Bearer ${input.credential}` }
          : {}),
      },
      body:
        init.body === undefined
          ? undefined
          : JSON.stringify(init.body),
    })
    if (!response.ok) {
      return {
        ok: false,
        outcome: failure(response.status),
      }
    }
    return { ok: true, body: await response.json() }
  } catch {
    return { ok: false, outcome: failure(503) }
  }
}

type Item = {
  number: number
  title: string
  html_url: string
  // present on an issue that is really a pull request
  pull_request?: unknown
}
// GitHub lists pull requests among issues; an agent asked for issues must not
// report them as issues.
const pick = (items: unknown, issuesOnly = false) =>
  (items as Item[])
    .filter(
      (i) => !issuesOnly || i.pull_request === undefined
    )
    .slice(0, 30)
    .map((i) => ({
      number: i.number,
      title: i.title,
      url: i.html_url,
    }))

async function perform(
  input: PerformInput
): Promise<PerformOutcome> {
  const repo = String(input.arguments.repository ?? "")
  if (!repository.test(repo)) {
    return {
      status: "refused",
      reason: "the repository must be named owner/name",
    }
  }
  switch (input.action) {
    case "list_pull_requests":
    case "list_issues": {
      const path =
        input.action === "list_issues" ? "issues" : "pulls"
      const got = await call(
        input,
        `/repos/${repo}/${path}`,
        {
          method: "GET",
        }
      )
      return got.ok
        ? {
            status: "performed",
            result: pick(
              got.body,
              input.action === "list_issues"
            ),
          }
        : got.outcome
    }
    case "comment_on_issue": {
      const number = Number(input.arguments.number)
      const text = String(input.arguments.body ?? "")
      if (
        !Number.isInteger(number) ||
        number < 1 ||
        !text
      ) {
        return {
          status: "refused",
          reason:
            "a comment needs an issue number and a body",
        }
      }
      const got = await call(
        input,
        `/repos/${repo}/issues/${number}/comments`,
        { method: "POST", body: { body: text } }
      )
      return got.ok
        ? {
            status: "performed",
            result: {
              url: (got.body as { html_url?: string })
                .html_url,
            },
          }
        : got.outcome
    }
    default:
      return {
        status: "refused",
        reason: `unknown action ${input.action}`,
      }
  }
}

// GitHub offers no read-only scope for private repositories, so the adapter
// works on public repositories: reading needs no scope, writing needs
// `public_repo` (BR-26).
const scopes: Record<string, string[]> = {
  "repository.read": [],
  "repository.write": ["public_repo"],
}

export function githubAdapter(credentials: {
  clientId: string
  clientSecret: string
}): Adapter {
  return {
    app: "github",
    name: "GitHub",
    actions: [
      {
        id: "list_pull_requests",
        description: "List pull requests of a repository",
        kind: "read",
        permission: "repository.read",
      },
      {
        id: "list_issues",
        description: "List issues of a repository",
        kind: "read",
        permission: "repository.read",
      },
      {
        id: "comment_on_issue",
        description: "Comment on an issue or pull request",
        kind: "write",
        permission: "repository.write",
      },
    ],
    requiresCredential: true,
    perform,
    // FR-83: deletes the grant the application holds for this user
    async revoke({ credential, fetch }) {
      const basic = Buffer.from(
        `${credentials.clientId}:${credentials.clientSecret}`
      ).toString("base64")
      const response = await fetch(
        `${api}/applications/${credentials.clientId}/grant`,
        {
          method: "DELETE",
          headers: {
            accept: "application/vnd.github+json",
            "content-type": "application/json",
            authorization: `Basic ${basic}`,
          },
          body: JSON.stringify({
            access_token: credential,
          }),
        }
      )
      return response.status === 204
    },
    scopesFor: (permission) => scopes[permission] ?? [],
    authorization: {
      authorizeUrl({ redirectUri, state, scopes }) {
        const url = new URL(
          "https://github.com/login/oauth/authorize"
        )
        url.search = new URLSearchParams({
          client_id: credentials.clientId,
          redirect_uri: redirectUri,
          state,
          scope: scopes.join(" "),
        }).toString()
        return url
      },
      async exchange({ code, redirectUri, fetch }) {
        const response = await fetch(
          "https://github.com/login/oauth/access_token",
          {
            method: "POST",
            headers: {
              accept: "application/json",
              "content-type": "application/json",
            },
            body: JSON.stringify({
              client_id: credentials.clientId,
              client_secret: credentials.clientSecret,
              code,
              redirect_uri: redirectUri,
            }),
          }
        )
        const body = (await response.json()) as {
          access_token?: string
          scope?: string
        }
        if (!response.ok || !body.access_token) {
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
