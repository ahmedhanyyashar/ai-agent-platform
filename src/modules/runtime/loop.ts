import type { ReasonCode, RunEvent } from "@/lib/contracts"
import type { Logger } from "@/lib/telemetry"

import type { GatewayClient } from "./gateway-client"

export type RuntimeDeps = {
  gateway: GatewayClient
  log: Logger
  journal(
    step: string,
    outcome: RunEvent["outcome"]
  ): Promise<void>
}

export type RuntimeResult =
  { ok: true } | { ok: false; reason: ReasonCode }

// The no-op run: one action through the gateway. The run token is the run id
// until the gateway verifies signed tokens.
export async function executeRun(
  run: { id: string },
  deps: RuntimeDeps
): Promise<RuntimeResult> {
  const step = "fake.noop"
  await deps.journal(step, "started")
  try {
    const response = await deps.gateway.perform({
      runToken: run.id,
      app: "fake",
      action: "noop",
      arguments: {},
      idempotencyKey: `${run.id}:${step}`,
    })
    if (response.status === "refused") {
      await deps.journal(step, "refused")
      return { ok: false, reason: "app_error" }
    }
    await deps.journal(step, "succeeded")
    return { ok: true }
  } catch (error) {
    deps.log.warn("gateway call failed", { step, error })
    await deps.journal(step, "failed")
    return { ok: false, reason: "service_error" }
  }
}
