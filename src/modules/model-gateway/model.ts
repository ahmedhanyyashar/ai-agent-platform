import { createAnthropic } from "@ai-sdk/anthropic"
import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { createOpenAI } from "@ai-sdk/openai"
import type { LanguageModel } from "ai"

export type ModelConfig = {
  provider?: "openai" | "anthropic" | "google"
  name?: string
  apiKey?: string
}

// SP-6, SP-10: the reasoning service is chosen by configuration. With no
// provider, model name or key there is no model and the callers answer that
// the service is unavailable.
export function modelFromConfig(
  config: ModelConfig
): LanguageModel | undefined {
  const { provider, name, apiKey } = config
  if (!provider || !name || !apiKey) return undefined
  switch (provider) {
    case "openai":
      return createOpenAI({ apiKey })(name)
    case "anthropic":
      return createAnthropic({ apiKey })(name)
    case "google":
      return createGoogleGenerativeAI({ apiKey })(name)
  }
}
