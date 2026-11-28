// BR-3: an action is allowed only when its "app.action" pair is in the
// snapshot taken when the run was requested.
export function inSnapshot(
  snapshot: readonly string[],
  app: string,
  action: string
) {
  return snapshot.includes(`${app}.${action}`)
}
