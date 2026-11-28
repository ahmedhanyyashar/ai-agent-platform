import { parameters } from "@/lib/config"
import { agentInput } from "@/lib/contracts"
import {
  countAgents,
  getAccountTimezone,
  saveAgentVersion,
  withAccount,
  type Database,
} from "@/lib/data-access"
import { validateSchedule } from "@/lib/schedule"

export const quotaMessage = `The agents quota is ${parameters.agentsQuota}. Delete an agent to create another.`

export type SaveResult =
  | { ok: true; id: string; version: number }
  | { ok: false; reason: "invalid"; fields: string[] }
  | { ok: false; reason: "quota"; message: string }
  | { ok: false; reason: "not_found" }

// BR-5, BR-10: a save with every required field creates the next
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
      // BR-13: a new agent beyond the agents quota is refused
      if (
        agentId === null &&
        (await countAgents(scope)) >= parameters.agentsQuota
      ) {
        return "quota" as const
      }
      // FR-34: a schedule that cannot be kept is refused
      if (
        !validateSchedule(
          rest.schedule,
          await getAccountTimezone(scope)
        ).ok
      ) {
        return "schedule" as const
      }
      return saveAgentVersion(scope, agentId, {
        ...rest,
        image: image ?? null,
      })
    }
  )
  if (saved === "schedule") {
    return {
      ok: false,
      reason: "invalid",
      fields: ["schedule"],
    }
  }
  if (saved === "quota") {
    return {
      ok: false,
      reason: "quota",
      message: quotaMessage,
    }
  }
  return saved
    ? { ok: true, ...saved }
    : { ok: false, reason: "not_found" }
}
