import { generateText } from "ai"

import { loadConfig } from "@/lib/config"
import { modelFromConfig } from "@/modules/model-gateway"

// Makes one real model call through the model the application builds from
// MODEL_PROVIDER, MODEL_NAME and MODEL_API_KEY (the same construction
// `pnpm eval:usability` uses) and prints PASS with the model and latency, or
// the provider's error. No database is needed. The key is never printed.
// Run with `pnpm test:provider`.
const { env } = loadConfig("web")
const model = modelFromConfig({
  provider: env.MODEL_PROVIDER,
  name: env.MODEL_NAME,
  apiKey: env.MODEL_API_KEY,
})
if (!model) {
  console.error("FAIL no model is configured")
  process.exit(2)
}
const started = Date.now()
try {
  const result = await generateText({
    model,
    prompt: "Reply with the single word: ok",
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(30_000),
  })
  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  console.log(
    `PASS ${env.MODEL_NAME} ${seconds} s reply=${JSON.stringify(result.text.trim().slice(0, 40))}`
  )
} catch (error) {
  const message = (
    error instanceof Error ? error.message : String(error)
  ).replaceAll(env.MODEL_API_KEY ?? "\0", "[key]")
  console.error(`FAIL ${env.MODEL_NAME}: ${message}`)
  process.exitCode = 1
}
