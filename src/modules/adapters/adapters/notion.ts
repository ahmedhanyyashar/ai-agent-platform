import type {
  Adapter,
  PerformInput,
  PerformOutcome,
} from "../contract"
import { call } from "./http"

const api = "https://api.notion.com/v1"
const headers = { "notion-version": "2022-06-28" }
const pageId = /^[0-9a-f-]{32,36}$/i

type Rich = { plain_text: string }[]
type Block = { type: string } & Record<string, unknown>

const text = (block: Block) =>
  (
    (block[block.type] as { rich_text?: Rich } | undefined)
      ?.rich_text ?? []
  )
    .map((t) => t.plain_text)
    .join("")

async function perform(
  input: PerformInput
): Promise<PerformOutcome> {
  const refuse = (reason: string): PerformOutcome => ({
    status: "refused",
    reason,
  })
  if (input.action === "search_pages") {
    const got = await call(
      "Notion",
      input,
      `${api}/search`,
      {
        method: "POST",
        headers,
        body: {
          query: String(input.arguments.query ?? ""),
          filter: { property: "object", value: "page" },
          page_size: 20,
        },
      }
    )
    if (!got.ok) return got.outcome
    const results = ((got.body as { results?: unknown[] })
      .results ?? []) as {
      id: string
      url: string
      properties?: Record<
        string,
        { type: string; title?: Rich }
      >
    }[]
    return {
      status: "performed",
      result: results.map((p) => ({
        id: p.id,
        url: p.url,
        title: Object.values(p.properties ?? {})
          .filter((v) => v.type === "title")
          .flatMap((v) => v.title ?? [])
          .map((t) => t.plain_text)
          .join(""),
      })),
    }
  }
  const id = String(input.arguments.page ?? "")
  if (
    ["read_page", "append_to_page"].includes(
      input.action
    ) &&
    !pageId.test(id)
  ) {
    return refuse("name the page by its id")
  }
  if (input.action === "read_page") {
    const got = await call(
      "Notion",
      input,
      `${api}/blocks/${id}/children?page_size=50`,
      { method: "GET", headers }
    )
    if (!got.ok) return got.outcome
    const blocks = ((got.body as { results?: Block[] })
      .results ?? []) as Block[]
    return {
      status: "performed",
      result: blocks.map(text).filter(Boolean),
    }
  }
  if (input.action === "append_to_page") {
    const content = String(input.arguments.text ?? "")
    if (!content) return refuse("an addition needs text")
    const got = await call(
      "Notion",
      input,
      `${api}/blocks/${id}/children`,
      {
        method: "PATCH",
        headers,
        body: {
          children: [
            {
              object: "block",
              type: "paragraph",
              paragraph: {
                rich_text: [
                  { type: "text", text: { content } },
                ],
              },
            },
          ],
        },
      }
    )
    return got.ok
      ? { status: "performed", result: { appended: true } }
      : got.outcome
  }
  return refuse(`unknown action ${input.action}`)
}

// Notion grants access page by page at authorization, not by scope.
export function notionAdapter(credentials: {
  clientId: string
  clientSecret: string
}): Adapter {
  return {
    app: "notion",
    name: "Notion",
    actions: [
      {
        id: "search_pages",
        description:
          "Search the pages shared with the platform",
        kind: "read",
        permission: "page.read",
      },
      {
        id: "read_page",
        description: "Read the text of a page",
        kind: "read",
        permission: "page.read",
      },
      {
        id: "append_to_page",
        description: "Add a paragraph to a page",
        kind: "write",
        permission: "page.write",
      },
    ],
    requiresCredential: true,
    perform,
    scopesFor: () => [],
    authorization: {
      authorizeUrl({ redirectUri, state }) {
        const url = new URL(`${api}/oauth/authorize`)
        url.search = new URLSearchParams({
          client_id: credentials.clientId,
          redirect_uri: redirectUri,
          response_type: "code",
          owner: "user",
          state,
        }).toString()
        return url
      },
      async exchange({ code, redirectUri, fetch }) {
        const basic = Buffer.from(
          `${credentials.clientId}:${credentials.clientSecret}`
        ).toString("base64")
        const response = await fetch(`${api}/oauth/token`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Basic ${basic}`,
          },
          body: JSON.stringify({
            grant_type: "authorization_code",
            code,
            redirect_uri: redirectUri,
          }),
        })
        const body = (await response.json()) as {
          access_token?: string
        }
        if (!response.ok || !body.access_token) {
          throw new Error("the app refused the code")
        }
        return {
          credential: body.access_token,
          granted: [],
        }
      },
    },
  }
}
