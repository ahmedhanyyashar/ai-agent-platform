import { agentInput } from "@/lib/contracts"
import {
  saveAgentVersion,
  withAccount,
  type Database,
} from "@/lib/data-access"

export type SaveResult =
  | { ok: true; id: string; version: number }
  | { ok: false; reason: "invalid"; fields: string[] }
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
  const saved = await withAccount(db, accountId, (scope) =>
    saveAgentVersion(scope, agentId, {
      ...rest,
      image: image ?? null,
    })
  )
  return saved
    ? { ok: true, ...saved }
    : { ok: false, reason: "not_found" }
}
