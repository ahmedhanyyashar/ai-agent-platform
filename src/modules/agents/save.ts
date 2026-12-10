import { agentInput } from "@/lib/contracts"
import {
  countAgents,
  getAccountTimezone,
  getQuotas,
  saveAgentVersion,
  withAccount,
  type Database,
} from "@/lib/data-access"
import { validateSchedule } from "@/lib/schedule"
import { agentsQuotaMessage } from "@/modules/account"

export type SaveResult =
  | { ok: true; id: string; version: number }
  | {
      ok: false
      reason: "invalid"
      fields: string[]
      message?: string
    }
  | { ok: false; reason: "quota"; message: string }
  | { ok: false; reason: "not_found" }

// A save with every required field creates the next
// configuration version; an empty one is refused and names the fields. Pass
// an agent id to edit, none to create.
export async function saveAgent(
  db: Database,
  accountId: string,
  input: unknown,
  agentId: string | null = null
): Promise<SaveResult> {
  const parsed = agentInput.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      reason: "invalid",
      fields: [
        ...new Set(
          parsed.error.issues.map((issue) =>
            String(issue.path[0])
          )
        ),
      ],
    }
  }
  const { image, ...rest } = parsed.data
  const saved = await withAccount(
    db,
    accountId,
    async (scope) => {
      // A new agent beyond the agents quota is refused
      if (agentId === null) {
        const { agentsQuota } = await getQuotas(scope)
        if ((await countAgents(scope)) >= agentsQuota) {
          return { quota: agentsQuota }
        }
      }
      // A schedule that cannot be kept is refused
      const checked = validateSchedule(
        rest.schedule,
        await getAccountTimezone(scope)
      )
      if (!checked.ok) {
        return {
          schedule: checked.problems
            .map((p) => p.message)
            .join(" "),
        }
      }
      return saveAgentVersion(scope, agentId, {
        ...rest,
        image: image ?? null,
      })
    }
  )
  if (saved && "schedule" in saved) {
    return {
      ok: false,
      reason: "invalid",
      fields: ["schedule"],
      message: saved.schedule,
    }
  }
  if (saved && "quota" in saved) {
    return {
      ok: false,
      reason: "quota",
      message: agentsQuotaMessage(saved.quota),
    }
  }
  return saved
    ? { ok: true, ...saved }
    : { ok: false, reason: "not_found" }
}
