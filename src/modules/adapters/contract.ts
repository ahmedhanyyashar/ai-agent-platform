// IF-2: what an adapter declares about its app. Performing actions joins
// the contract with the action gateway (SL-7).
export type ActionDefinition = {
  id: string
  description: string
  kind: "read" | "write"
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

export type Adapter = {
  app: string
  name: string
  actions: ActionDefinition[]
  // Scopes of the app for each permission; some permissions need none.
  scopesFor(permission: string): string[]
  authorization: Authorization | null
}
