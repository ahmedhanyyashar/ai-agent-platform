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

// The no-op run: one action through the gateway, which journals the attempt
// and its outcome. The worker records only a failure to reach the gateway.
export async function executeRun(
  run: { id: string },
  deps: RuntimeDeps
): Promise<RuntimeResult> {
  const step = "fake.noop"
  try {
    const runToken = await deps.gateway.issueToken(run.id)
    const response = await deps.gateway.perform({
      runToken,
      app: "fake",
      action: "noop",
      arguments: {},
      idempotencyKey: `${run.id}:${step}`,
    })
    return response.status === "refused"
      ? { ok: false, reason: "app_error" }
      : { ok: true }
  } catch (error) {
    deps.log.warn("gateway call failed", { step, error })
    await deps.journal(step, "failed")
    return { ok: false, reason: "service_error" }
  }
}
