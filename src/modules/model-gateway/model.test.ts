import { describe, expect, it } from "vitest"

import { modelFromConfig } from "./model"

describe("modelFromConfig", () => {
  it("SP-6: without a provider, a model name and a key there is no model", () => {
    expect(modelFromConfig({})).toBeUndefined()
    expect(
      modelFromConfig({ provider: "openai", name: "m" })
    ).toBeUndefined()
    expect(
      modelFromConfig({ name: "m", apiKey: "k" })
    ).toBeUndefined()
  })

  it("SP-6: each provider builds an AI SDK language model by configuration", () => {
    for (const provider of [
      "openai",
      "anthropic",
      "google",
    ] as const) {
      const model = modelFromConfig({
        provider,
        name: "some-model",
        apiKey: "key",
      })
      expect(model).toMatchObject({ modelId: "some-model" })
    }
  })
})
