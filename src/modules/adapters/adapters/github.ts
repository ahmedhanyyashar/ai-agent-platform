import type { Adapter } from "../contract"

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
