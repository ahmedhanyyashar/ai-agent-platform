import {
  accountMetadata,
  findAccountIds,
  withSystem,
  type Database,
} from "@/lib/data-access"

// FR-73, BR-28: accounts matching an id or an identity address, with
// metadata, run status and failure reasons; never results, chat or agent
// configuration.
export async function lookupAccount(
  db: Database,
  query: string
) {
  const text = query.trim()
  if (text === "") return []
  return withSystem(db, "operator", async (scope) => {
    const found = []
    for (const id of await findAccountIds(scope, text)) {
      const account = await accountMetadata(scope, id)
      if (account) found.push(account)
    }
    return found
  })
}
