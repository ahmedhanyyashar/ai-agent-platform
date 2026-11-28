import { catalog } from "@/modules/adapters"
import type { CreationDeps } from "@/modules/creation"
import type { ReasoningProvider } from "@/modules/model-gateway"

import { getDatabase } from "./context"

// The reasoning service the web application calls. None is installed until
// a provider is chosen (SP-6); tests and development set a fake.
let provider: ReasoningProvider | undefined

export function setModelProvider(
  next: ReasoningProvider | undefined
) {
  provider = next
}

export function creationDeps(): CreationDeps | null {
  return provider
    ? { db: getDatabase(), provider, catalog: catalog() }
    : null
}
