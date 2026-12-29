import { loadConfig } from "@/lib/config"

const local = new Set(["localhost", "127.0.0.1", "[::1]"])

// The one-click operator sign-in exists only for a local demo run: switched on
// by name, never in a production build, and only on a local app address.
export function demoOperatorEnabled(
  production = process.env.NODE_ENV === "production"
) {
  const { env } = loadConfig("web")
  return (
    env.DEMO_OPERATOR === "1" &&
    !production &&
    local.has(new URL(env.NEXT_PUBLIC_APP_URL).hostname)
  )
}
