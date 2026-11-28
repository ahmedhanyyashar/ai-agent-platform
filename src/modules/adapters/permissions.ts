import type { Adapter } from "./contract"

// The permissions the given actions need, and the app scopes that grant
// exactly them (BR-26). Unknown actions are an error, not an extra scope.
export function permissionsFor(
  adapter: Adapter,
  actionIds: string[]
) {
  const permissions = new Set<string>()
  for (const id of actionIds) {
    const action = adapter.actions.find((a) => a.id === id)
    if (!action) throw new Error(`unknown action ${id}`)
    permissions.add(action.permission)
  }
  return [...permissions].sort()
}

export function scopesFor(
  adapter: Adapter,
  actionIds: string[]
) {
  return [
    ...new Set(
      permissionsFor(adapter, actionIds).flatMap((p) =>
        adapter.scopesFor(p)
      )
    ),
  ].sort()
}
