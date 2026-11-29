import { loadConfig, parameters } from "@/lib/config"
import { openVault } from "@/lib/secrets"
import { oidcProvider } from "@/modules/account"

export const sessionCookie = "session"
export const flowCookie = "sign_in_flow"
export const operatorCookie = "operator_session"

export function readCookie(request: Request, name: string) {
  for (const part of (
    request.headers.get("cookie") ?? ""
  ).split(";")) {
    const [key, ...rest] = part.trim().split("=")
    if (key === name) return rest.join("=")
  }
  return null
}

// A cookie the page's scripts cannot read, sent only to this site.
export function setCookie(
  name: string,
  value: string,
  options: { path: string; maxAgeSeconds: number }
) {
  const secure =
    loadConfig("web").env.NEXT_PUBLIC_APP_URL.startsWith(
      "https:"
    )
  return [
    `${name}=${value}`,
    `Path=${options.path}`,
    `Max-Age=${options.maxAgeSeconds}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ")
}

export const sessionMaxAgeSeconds =
  parameters.sessionAbsoluteDays * 24 * 60 * 60

let providers: ReturnType<typeof oidcProvider>[] | undefined

export function identityProviders() {
  providers ??=
    loadConfig("web").env.AUTH_PROVIDERS.map(oidcProvider)
  return providers
}

// The vault for credentials, held by the connection module only.
export function connectionVault() {
  const { env } = loadConfig("web")
  return openVault({
    backend: env.SECRETS_BACKEND,
    keyId: env.KEY_ID,
    identity: "connections",
  })
}

export function redirect(to: URL | string, status = 302) {
  return new Response(null, {
    status,
    headers: { location: String(to) },
  })
}
