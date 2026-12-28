import type { LanguageModel } from "ai"

import { loadConfig } from "@/lib/config"
import {
  isDemoAccount,
  withAccount,
} from "@/lib/data-access"
import { catalog } from "@/modules/adapters"
import type { CreationDeps } from "@/modules/creation"
import { demoModel } from "@/modules/demo-model"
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

const scripted = demoModel()

async function currentModel(accountId: string) {
  if (override !== null) return override
  const { env } = loadConfig("web")
  if (
    env.DEMO_REPLIES === "scripted" &&
    (await withAccount(
      getDatabase(),
      accountId,
      isDemoAccount
    ))
  ) {
    return scripted
  }
  configured ??= modelFromConfig({
    provider: env.MODEL_PROVIDER,
    name: env.MODEL_NAME,
    apiKey: env.MODEL_API_KEY,
  })
  return configured
}

export async function creationDeps(
  accountId: string
): Promise<CreationDeps | null> {
  const model = await currentModel(accountId)
  return model
    ? { db: getDatabase(), model, catalog: catalog() }
    : null
}

// The chat answers with the same reasoning service; without one only the
// declines and the thread work.
export async function chatDeps(accountId: string) {
  return {
    db: getDatabase(),
    model: await currentModel(accountId),
    catalog: catalog(),
  }
}
