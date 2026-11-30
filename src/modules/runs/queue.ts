import {
  createRun,
  findRunByKey,
  getAgentVersion,
  isUniqueViolation,
  lockAccount,
  withAccount,
  type AccountScope,
  type Database,
  type RunRow,
} from "@/lib/data-access"
import { enqueueRun } from "@/lib/jobs"

import {
  conditionMessages,
  failedCondition,
  type Condition,
} from "./guards"

export type RequestResult =
  | { ok: true; run: RunRow; repeated: boolean }
  | { ok: false; condition: Condition; message: string }
  | null

// Until the skeleton agent is replaced, a run of agent version 0 may
// perform the no-op action only.
const skeletonSnapshot = ["fake.noop"]

// BR-3: the "app.action" pairs a run of the agent may perform.
export async function permissionSnapshot(
  scope: AccountScope,
  agent: { id: string; currentVersion: number }
) {
  const config = await getAgentVersion(
    scope,
    agent.id,
    agent.currentVersion
  )
  return config
    ? config.skills.flatMap((s) =>
        s.actions.map((a) => `${s.app}.${a}`)
      )
    : skeletonSnapshot
}

// FR-41, FR-84, FR-51: queues a run when every guard holds, otherwise
// refuses naming the condition. Null when the agent is not the account's.
// A repeated request with the same key returns the run it made and does not
// count again.
export function requestRun(
  db: Database,
  accountId: string,
  agentId: string,
  options: {
    idempotencyKey?: string
    now?: Date
    dailyRunCap?: number | null
  } = {}
): Promise<RequestResult> {
  const refuse = (condition: Condition, message: string) =>
    ({ ok: false, condition, message }) as const
  return withAccount(db, accountId, async (scope) => {
    // one request of the account decides at a time, so the quota holds
    await lockAccount(scope)
    if (options.idempotencyKey) {
      const earlier = await findRunByKey(
        scope,
        options.idempotencyKey
      )
      if (earlier && earlier.agentId === agentId) {
        return { ok: true, run: earlier, repeated: true }
      }
    }
    const checked = await failedCondition(
      scope,
      agentId,
      options.now ?? new Date(),
      options.dailyRunCap
    )
    if (!checked) return null
    if (checked.condition) {
      return refuse(
        checked.condition,
        checked.message ?? ""
      )
    }
    const { agent } = checked
    const snapshot = await permissionSnapshot(scope, agent)
    try {
      // a savepoint keeps the transaction usable when a concurrent request
      // won the one open run of the agent
      const run = await scope.tx.transaction((inner) =>
        createRun(
          { ...scope, tx: inner as typeof scope.tx },
          agent.id,
          snapshot,
          {
            agentVersion: agent.currentVersion,
            requestKey: options.idempotencyKey,
          }
        )
      )
      if (!run) return null
      await enqueueRun(db, scope.tx, run.id)
      return { ok: true, run, repeated: false }
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
      return refuse(
        "run_in_progress",
        conditionMessages.run_in_progress
      )
    }
  })
}
