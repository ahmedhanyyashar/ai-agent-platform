// The simulated apps over seeded data (D-33). They are in every account's
// catalog, count as connected and need no credential.
export const sampleApps = [
  "mail",
  "documents",
  "chat",
] as const
export type SampleApp = (typeof sampleApps)[number]

export const isSampleApp = (app: string) =>
  (sampleApps as readonly string[]).includes(app)
