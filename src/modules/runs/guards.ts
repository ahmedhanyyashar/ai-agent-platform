import { parameters } from "@/lib/config"
import {
  countQueuedRunsSince,
  countRunsQueuedToday,
  getAgent,
  hasOpenRun,
  isSuspended,
  type AccountScope,
} from "@/lib/data-access"
import { missingApps } from "@/modules/agents"

export type Condition =
  | "suspended"
  | "paused"
  | "needs_connection"
  | "run_in_progress"
  | "quota"
  | "run_cap"

export const conditionMessages: Record<Condition, string> =
  {
    suspended:
      "The account is suspended, so runs cannot be requested.",
    paused: "The agent is paused. Resume it to run it.",
    needs_connection:
      "The agent needs an app connected before it can run.",
    run_in_progress:
      "This agent already has a run in progress.",
    run_cap:
      "The platform has reached its daily run limit. Try again tomorrow.",
    quota: `The runs quota of ${parameters.runsQuotaPerMonth} for this month is used.`,
  }

export function monthStart(now: Date) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  )
}

// FR-41, FR-84: the first condition that stops a run, or null when the run
// may be queued. Null agent when it is not the account's.
export async function failedCondition(
  scope: AccountScope,
  agentId: string,
  now: Date,
  dailyRunCap: number | null = parameters.dailyRunCap
): Promise<
  | ({
      agent: NonNullable<
        Awaited<ReturnType<typeof getAgent>>
      >
    } & {
      condition: Condition | null
    })
  | null
> {
  const agent = await getAgent(scope, agentId)
  if (!agent) return null
  const condition =
    await (async (): Promise<Condition | null> => {
      if (await isSuspended(scope)) return "suspended"
      if (agent.status === "paused") return "paused"
      if (
        (
          await missingApps(
            scope,
            agent.id,
            agent.currentVersion
          )
        ).length > 0
      ) {
        return "needs_connection"
      }
      if (await hasOpenRun(scope, agent.id)) {
        return "run_in_progress"
      }
      if (
        (await countQueuedRunsSince(
          scope,
          monthStart(now)
        )) >= parameters.runsQuotaPerMonth
      ) {
        return "quota"
      }
      // BR-32, P-16: without a cap (null) every run is allowed
      if (
        dailyRunCap !== null &&
        (await countRunsQueuedToday(scope)) >= dailyRunCap
      ) {
        return "run_cap"
      }
      return null
    })()
  return { agent, condition }
}
