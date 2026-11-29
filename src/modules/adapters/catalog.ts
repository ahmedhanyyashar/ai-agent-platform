import { loadConfig } from "@/lib/config"

import { githubAdapter } from "./adapters/github"
import { notionAdapter } from "./adapters/notion"
import { slackAdapter } from "./adapters/slack"
import type { Adapter } from "./contract"
import { sampleAdapters } from "./sample"

// The apps this deployment offers. An app whose credentials are not
// configured is listed as unavailable (ENT-4).
export function catalog(
  env = loadConfig("web").env
): { adapter: Adapter; available: boolean }[] {
  const github =
    env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
  return [
    {
      adapter: githubAdapter({
        clientId: env.GITHUB_CLIENT_ID ?? "",
        clientSecret: env.GITHUB_CLIENT_SECRET ?? "",
      }),
      available: Boolean(github),
    },
    {
      adapter: slackAdapter({
        clientId: env.SLACK_CLIENT_ID ?? "",
        clientSecret: env.SLACK_CLIENT_SECRET ?? "",
      }),
      available: Boolean(
        env.SLACK_CLIENT_ID && env.SLACK_CLIENT_SECRET
      ),
    },
    {
      adapter: notionAdapter({
        clientId: env.NOTION_CLIENT_ID ?? "",
        clientSecret: env.NOTION_CLIENT_SECRET ?? "",
      }),
      available: Boolean(
        env.NOTION_CLIENT_ID && env.NOTION_CLIENT_SECRET
      ),
    },
    // the sample apps are in every catalog (FR-98)
    ...sampleAdapters.map((adapter) => ({
      adapter,
      available: true,
    })),
  ]
}
