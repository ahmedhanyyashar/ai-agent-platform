import type { RunEvent } from "@/lib/contracts"
import {
  appendRunEvent,
  type Database,
} from "@/lib/data-access"

export function journalFor(
  db: Database,
  run: { id: string; accountId: string }
) {
  return async (
    step: string,
    outcome: RunEvent["outcome"]
  ) => {
    await appendRunEvent(db, {
      runId: run.id,
      accountId: run.accountId,
      step,
      outcome,
    })
  }
}
