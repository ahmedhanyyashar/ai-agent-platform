// IF-2: what an adapter declares about its app. Performing actions joins
// the contract with the action gateway (SL-7).
export type ActionDefinition = {
  id: string
  description: string
  kind: "read" | "write"
  // a write the app applies once however often the request repeats; a
  // write without it is never repeated after an unknown outcome (BR-23)
  idempotent?: boolean
  // the permission the action needs; the adapter maps it to app scopes
  permission: string
}

export type Authorization = {
  // The app's address the user is sent to, asking for exactly `scopes`.
  authorizeUrl(input: {
    redirectUri: string
    state: string
    scopes: string[]
  }): URL
  // Trades the code from the callback for a credential and the scopes the
  // app granted.
  exchange(input: {
    code: string
    redirectUri: string
    fetch: typeof fetch
  }): Promise<{ credential: string; granted: string[] }>
}

export type PerformInput = {
  action: string
  arguments: Record<string, unknown>
  // the connection's credential, read by the gateway; null for an app that
  // needs none
  credential: string | null
  fetch: typeof fetch
}

export type PerformOutcome =
  | { status: "performed"; result: unknown }
  | { status: "refused"; reason: string }
  | {
      status: "failed"
      reason:
        "connection_invalid" | "app_error" | "service_error"
      message: string
    }

export type Adapter = {
  // whether performing needs the connection's credential (sample apps need
  // none)
  requiresCredential: boolean
  // maps an app's failures to reason codes; never returns the credential
  perform(input: PerformInput): Promise<PerformOutcome>
  app: string
  name: string
  actions: ActionDefinition[]
  // Scopes of the app for each permission; some permissions need none.
  scopesFor(permission: string): string[]
  authorization: Authorization | null
  // Withdraws the platform access at the app; true when the app confirms.
  // An app without it keeps the grant until the user removes it there.
  revoke?(input: {
    credential: string
    fetch: typeof fetch
  }): Promise<boolean>
}
