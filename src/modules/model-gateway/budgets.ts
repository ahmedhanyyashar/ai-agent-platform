import { parameters } from "@/lib/config"
import {
  tokensUsed,
  withAccount,
  type Database,
} from "@/lib/data-access"

export type Budget = {
  runTokens: number
  accountDailyTokens: number
}

// P-22 and P-23, starting values that cost measurement (SL-40) tunes.
export function budgetFor(): Budget {
  return {
    runTokens: parameters.runTokenBudget,
    accountDailyTokens: parameters.accountDailyTokenBudget,
  }
}

// Which budget, if any, is already spent for this account and run.
export function spentBudget(
  db: Database,
  accountId: string,
  runId: string | undefined,
  budget: Budget,
  now = new Date()
) {
  const dayStart = new Date(now)
  dayStart.setUTCHours(0, 0, 0, 0)
  return withAccount(db, accountId, async (scope) => {
    if (
      runId &&
      (await tokensUsed(scope, { runId })) >=
        budget.runTokens
    ) {
      return "run" as const
    }
    if (
      (await tokensUsed(scope, { since: dayStart })) >=
      budget.accountDailyTokens
    ) {
      return "account" as const
    }
    return null
  })
}
