import type {
  PerformActionRequest,
  PerformActionResponse,
} from "@/lib/contracts"
import {
  appendRunEvent,
  getRunForGateway,
  withSystem,
  type Database,
} from "@/lib/data-access"

import type { TokenAuthority } from "./auth"
import { fakeAdapter, type Adapter } from "./fake-adapter"
import { modeAllows } from "./modes"
import { inSnapshot } from "./snapshot"

const adapters: Adapter[] = [fakeAdapter]

export type GatewayDeps = {
  db: Database
  tokens: TokenAuthority
  // what a worker presents to be issued run tokens
  workerCredential: Buffer
}

const refused = (
  reason: string
): PerformActionResponse => ({
  status: "refused",
  reason,
})

// Checks the token, the run's state, the permission snapshot and the mode,
// then calls the adapter. Every attempt on a live run is journaled with its
// outcome, refusals included (FR-44, BR-3).
export async function performAction(
  deps: GatewayDeps,
  request: PerformActionRequest
): Promise<PerformActionResponse> {
  const token = deps.tokens.verify(request.runToken)
  if (!token.ok) return refused(`token ${token.reason}`)
  const { runId, accountId } = token.claims
  const step = `${request.app}.${request.action}`

  const journal = (
    outcome: "started" | "succeeded" | "failed" | "refused"
  ) =>
    withSystem(deps.db, "gateway", (scope) =>
      appendRunEvent(scope, {
        runId,
        accountId,
        step,
        outcome,
      })
    )

  const run = await withSystem(
    deps.db,
    "gateway",
    (scope) => getRunForGateway(scope, runId)
  )
  if (
    !run ||
    run.accountId !== accountId ||
    run.status !== "running"
  ) {
    return refused("run is not active")
  }

  const adapter = adapters.find(
    (a) => a.app === request.app
  )
  const kind = adapter?.kinds[request.action]
  if (
    !adapter ||
    !kind ||
    !inSnapshot(
      run.permissionSnapshot,
      request.app,
      request.action
    ) ||
    !modeAllows(run.mode, kind)
  ) {
    await journal("refused")
    return refused("action not permitted for this run")
  }

  await journal("started")
  try {
    const response = adapter.perform(
      request.action,
      request.arguments
    )
    await journal(
      response.status === "performed"
        ? "succeeded"
        : "refused"
    )
    return response
  } catch (error) {
    await journal("failed")
    throw error
  }
}

// The token a run uses for its actions, issued only for a run that is
// running; it expires with the run time limit.
export async function issueRunToken(
  deps: GatewayDeps,
  runId: string,
  limitMinutes: number,
  now = Date.now()
) {
  const run = await withSystem(
    deps.db,
    "gateway",
    (scope) => getRunForGateway(scope, runId)
  )
  if (!run || run.status !== "running") return null
  return deps.tokens.issue({
    runId,
    accountId: run.accountId,
    expiresAt: now + limitMinutes * 60_000,
  })
}
