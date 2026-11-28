// Credentials and content seeded into a test so a scan can prove they never
// reach a log, an event or an error.
export function canaries() {
  return {
    token: "sk-canary-4f9a1c2e7b8d",
    bearer: "Bearer canary.header.signature",
    password: "canary-db-password",
    content: "canary content of a user prompt",
  } as const
}
