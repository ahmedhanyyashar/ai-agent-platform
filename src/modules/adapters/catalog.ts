import { loadConfig } from "@/lib/config"

import { githubAdapter } from "./adapters/github"
import type { Adapter } from "./contract"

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
  ]
}
