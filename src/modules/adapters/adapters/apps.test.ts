import { describe, expect, it } from "vitest"

import { notionAdapter } from "./notion"
import { slackAdapter } from "./slack"

const creds = { clientId: "id", clientSecret: "secret" }
const reply = (body: unknown) =>
  (async () =>
    Response.json(body)) as unknown as typeof fetch

describe("slack", () => {
  const slack = slackAdapter(creds)
  const run = (
    action: string,
    args: object,
    body: unknown
  ) =>
    slack.perform({
      action,
      arguments: args as Record<string, unknown>,
      credential: "t",
      fetch: reply(body),
    })

  it("reads messages", async () => {
    expect(
      await run(
        "read_channel_messages",
        { channel: "C0123" },
        {
          ok: true,
          messages: [{ user: "U1", text: "hi", ts: "1" }],
        }
      )
    ).toEqual({
      status: "performed",
      result: [{ author: "U1", text: "hi", at: "1" }],
    })
  })

  it("maps a revoked token on a 200 answer to an invalid connection", async () => {
    expect(
      await run(
        "list_channels",
        {},
        { ok: false, error: "token_revoked" }
      )
    ).toMatchObject({
      status: "failed",
      reason: "connection_invalid",
    })
  })

  it("refuses a channel that is not an id", async () => {
    expect(
      await run(
        "post_message",
        { channel: "general", text: "x" },
        {}
      )
    ).toMatchObject({ status: "refused" })
  })
})

describe("notion", () => {
  it("reads the text of a page", async () => {
    const outcome = await notionAdapter(creds).perform({
      action: "read_page",
      arguments: {
        page: "0123456789abcdef0123456789abcdef",
      },
      credential: "t",
      fetch: reply({
        results: [
          {
            type: "paragraph",
            paragraph: {
              rich_text: [{ plain_text: "hello" }],
            },
          },
          { type: "divider", divider: {} },
        ],
      }),
    })
    expect(outcome).toEqual({
      status: "performed",
      result: ["hello"],
    })
  })
})
