import type { Adapter } from "../contract"
import { permissionsFor, scopesFor } from "../permissions"

export type Samples = Record<
  string,
  Record<string, unknown>
>

const probe = "kit-credential-9f3a"

const answering = (status: number, body: unknown = {}) =>
  (async () =>
    Response.json(body, {
      status,
    })) as unknown as typeof fetch

// NFR-14: the checks every adapter passes. Returns what fails, empty when the
// adapter conforms. `samples` gives valid arguments per action so the failure
// mapping can be exercised.
export async function runConformanceKit(
  adapter: Adapter,
  samples: Samples = {}
) {
  const failures: string[] = []
  const check = (ok: boolean, what: string) => {
    if (!ok) failures.push(`${adapter.app}: ${what}`)
  }
  const ids = adapter.actions.map((a) => a.id)
  check(
    new Set(ids).size === ids.length,
    "action ids repeat"
  )
  for (const a of adapter.actions) {
    check(
      a.kind === "read" || a.kind === "write",
      `${a.id} is neither read nor write`
    )
    check(
      Boolean(a.permission) && Boolean(a.description),
      `${a.id} lacks a permission or description`
    )
    check(
      a.id in samples || Object.keys(samples).length === 0,
      `${a.id} has no sample arguments`
    )
  }

  // BR-26: a read-only set of actions never asks for a write-only scope
  const reads = adapter.actions.filter(
    (a) => a.kind === "read"
  )
  const readScopes = new Set(
    scopesFor(
      adapter,
      reads.map((a) => a.id)
    )
  )
  const readPermissions = new Set(
    permissionsFor(
      adapter,
      reads.map((a) => a.id)
    )
  )
  for (const a of adapter.actions) {
    if (
      a.kind === "write" &&
      !readPermissions.has(a.permission)
    ) {
      for (const scope of adapter.scopesFor(a.permission)) {
        check(
          !readScopes.has(scope),
          `${a.permission} shares scope ${scope} with a read permission`
        )
      }
    }
  }

  // an unknown action is refused before any call to the app
  let calls = 0
  const counting = (async () => {
    calls += 1
    return Response.json({})
  }) as unknown as typeof fetch
  const unknown = await adapter.perform({
    action: "no_such_action",
    arguments: {},
    credential: adapter.requiresCredential ? probe : null,
    fetch: counting,
  })
  check(
    unknown.status === "refused" && calls === 0,
    "an unknown action is not refused before any call"
  )

  // the app's failures map to reason codes and never carry the credential
  if (adapter.requiresCredential) {
    const throwing = (async () => {
      throw new Error(probe)
    }) as unknown as typeof fetch
    const cases: [string, typeof fetch, string][] = [
      ["401", answering(401), "connection_invalid"],
      ["500", answering(500), "service_error"],
      ["429", answering(429), "service_error"],
      ["a network failure", throwing, "service_error"],
    ]
    for (const [id, args] of Object.entries(samples)) {
      for (const [name, fetch, reason] of cases) {
        const outcome = await adapter.perform({
          action: id,
          arguments: args,
          credential: probe,
          fetch,
        })
        check(
          outcome.status === "failed" &&
            outcome.reason === reason,
          `${id} answers ${name} with ${reason}`
        )
        check(
          !JSON.stringify(outcome).includes(probe),
          `${id} leaks the credential on ${name}`
        )
      }
    }
  }

  // authorization asks for exactly the given scopes and carries the state
  if (
    adapter.requiresCredential &&
    !adapter.authorization
  ) {
    check(
      false,
      "needs a credential but has no authorization"
    )
  }
  if (adapter.authorization) {
    const scopes = ["a:one", "b:two"]
    const url = adapter.authorization.authorizeUrl({
      redirectUri: "https://example.test/callback",
      state: "kit-state",
      scopes,
    })
    check(
      url.searchParams.get("state") === "kit-state",
      "the authorization address lacks the state"
    )
    // an app without scopes (Notion) sends none
    const asked = url.searchParams.get("scope")
    check(
      asked === null ||
        scopes.every((s) =>
          asked.split(/[ ,]/).includes(s)
        ),
      "the authorization address does not ask for the given scopes"
    )
  }
  return failures
}
