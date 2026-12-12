// Checks the web application's settings once, when the server starts, so a
// missing or malformed one (TRUSTED_PROXY_HOPS in production, for one) stops
// the start with the message naming it, instead of failing each page later
// with an error that hides the cause. The build has no settings to check.
export async function register() {
  if (process.env.NEXT_PHASE === "phase-production-build")
    return
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { checkSettings } =
    await import("./instrumentation-node")
  checkSettings()
}
