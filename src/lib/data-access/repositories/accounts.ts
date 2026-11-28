import type { AccountScope } from "../context"
import { accounts } from "../tables"

// Creates the account of the context when it does not exist yet.
export async function ensureAccount(scope: AccountScope) {
  await scope.tx
    .insert(accounts)
    .values({ id: scope.accountId })
    .onConflictDoNothing()
}
