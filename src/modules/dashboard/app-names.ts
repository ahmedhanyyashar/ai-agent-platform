// The name a person reads for an app: the catalog's display name, or
// the app's key when the catalog does not list it.
export function appDisplayNames(
  apps: string[],
  entries: { adapter: { app: string; name: string } }[]
): string[] {
  const names = new Map(
    entries.map((e) => [e.adapter.app, e.adapter.name])
  )
  return apps.map((app) => names.get(app) ?? app)
}
