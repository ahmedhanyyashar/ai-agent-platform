import { createFromSource } from "fumadocs-core/search/server"

import { guideSource } from "@/lib/guide"

// Search over the public guide; it reads no account data.
export const { GET } = createFromSource(guideSource, {
  language: "english",
})
