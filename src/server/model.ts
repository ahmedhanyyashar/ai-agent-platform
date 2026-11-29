import type { LanguageModel } from "ai"

import { loadConfig } from "@/lib/config"
import { catalog } from "@/modules/adapters"
import type { CreationDeps } from "@/modules/creation"
import { modelFromConfig } from "@/modules/model-gateway"

import { getDatabase } from "./context"

// The reasoning service the web application calls, chosen by configuration
// (MODEL_PROVIDER, MODEL_NAME, MODEL_API_KEY); without them there is none.
// Tests set a mock model.
let override: LanguageModel | undefined | null = null
let configured: LanguageModel | undefined

export function setModel(next: LanguageModel | undefined) {
  override = next
}

export function resetModel() {
  override = null
}

function currentModel() {
  if (override !== null) return override
  const { env } = loadConfig("web")
  configured ??= modelFromConfig({
    provider: env.MODEL_PROVIDER,
    name: env.MODEL_NAME,
    apiKey: env.MODEL_API_KEY,
  })
  return configured
}

export function creationDeps(): CreationDeps | null {
  const model = currentModel()
  return model
    ? { db: getDatabase(), model, catalog: catalog() }
    : null
}

// The chat answers with the same reasoning service; without one only the
// declines and the thread work.
export function chatDeps() {
  return {
    db: getDatabase(),
    model: currentModel(),
    catalog: catalog(),
  }
}
