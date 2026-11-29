import { describe, expect, it } from "vitest"

import { githubAdapter } from "@/modules/adapters/adapters/github"
import { notionAdapter } from "@/modules/adapters/adapters/notion"
import { slackAdapter } from "@/modules/adapters/adapters/slack"
import type { Adapter } from "@/modules/adapters/contract"
import {
  runConformanceKit,
  type Samples,
} from "@/modules/adapters/kit/conformance"
import { sampleAdapters } from "@/modules/adapters/sample"

import { fakeAdapter } from "./fake-adapter"

const none = { clientId: "id", clientSecret: "secret" }
const page = "0123456789abcdef0123456789abcdef"

// Every adapter passes the same kit (NFR-14). Apps that call out give sample
// arguments so the kit can exercise their failure mapping.
const adapters: [Adapter, Samples][] = [
  [
    {
      ...fakeAdapter,
      name: "Fake",
      scopesFor: () => [],
      authorization: null,
    },
    {},
  ],
  [
    githubAdapter(none),
    {
      list_pull_requests: { repository: "o/r" },
      list_issues: { repository: "o/r" },
      comment_on_issue: {
        repository: "o/r",
        number: 1,
        body: "hi",
      },
    },
  ],
  [
    slackAdapter(none),
    {
      list_channels: {},
      read_channel_messages: { channel: "C0123" },
      post_message: { channel: "C0123", text: "hi" },
    },
  ],
  [
    notionAdapter(none),
    {
      search_pages: { query: "x" },
      read_page: { page },
      append_to_page: { page, text: "hi" },
    },
  ],
  ...sampleAdapters.map((a): [Adapter, Samples] => [a, {}]),
]

describe.each(adapters)(
  "adapter $0.app",
  (adapter, samples) => {
    it("NFR-14: conforms to the contract kit", async () => {
      expect(
        await runConformanceKit(adapter, samples)
      ).toEqual([])
    })
  }
)

describe("the kit", () => {
  it("reports an adapter that leaks, repeats or shares scopes", async () => {
    const bad: Adapter = {
      ...githubAdapter(none),
      actions: [
        {
          id: "a",
          description: "d",
          kind: "read",
          permission: "p.read",
        },
        {
          id: "a",
          description: "d",
          kind: "write",
          permission: "p.write",
        },
      ],
      scopesFor: () => ["same"],
      perform: async (input) => ({
        status: "failed",
        reason: "app_error",
        message: String(input.credential),
      }),
    }
    const failures = await runConformanceKit(bad, {
      a: {},
    })
    expect(failures.length).toBeGreaterThanOrEqual(3)
  })
})
