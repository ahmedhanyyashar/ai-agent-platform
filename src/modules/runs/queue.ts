import { createRun, type Database } from "@/lib/data-access"

export function requestRun(
  db: Database,
  input: { accountId: string; agentId: string }
) {
  return createRun(db, input)
}
