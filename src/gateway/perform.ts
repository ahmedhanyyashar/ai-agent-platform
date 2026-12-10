import type {
  PerformActionRequest,
  PerformActionResponse,
} from "@/lib/contracts"
import {
  appendRunEvent,
  expireConnection,
  getConnectionForGateway,
  getRunForGateway,
  listDisabledApps,
  withSystem,
  type Database,
} from "@/lib/data-access"
import type { Vault } from "@/lib/secrets"
import { githubAdapter } from "@/modules/adapters/adapters/github"
import { notionAdapter } from "@/modules/adapters/adapters/notion"
import { slackAdapter } from "@/modules/adapters/adapters/slack"
import type { Adapter } from "@/modules/adapters/contract"
import { sampleAdapters } from "@/modules/adapters/sample"

import type { TokenAuthority } from "./auth"
import { fakeAdapter } from "./fake-adapter"
import { modeAllows } from "./modes"
import { inSnapshot } from "./snapshot"

type GatewayAdapter = Pick<
  Adapter,
  "app" | "actions" | "requiresCredential" | "perform"
>

// The apps the gateway can perform actions for. The adapters'
// perform path does not use the OAuth client settings.
const adapters: GatewayAdapter[] = [
  fakeAdapter,
  githubAdapter({ clientId: "", clientSecret: "" }),
  slackAdapter({ clientId: "", clientSecret: "" }),
  notionAdapter({ clientId: "", clientSecret: "" }),
  ...sampleAdapters,
]

export type GatewayDeps = {
  // the OAuth client of the apps, needed to revoke a grant
  githubClient?: { clientId: string; clientSecret: string }
  db: Database
  tokens: TokenAuthority
  // what a worker presents to be issued run tokens
  workerCredential: Buffer
  // the gateway identity of the vault: the only reader of credentials
  vault: Vault
  fetch?: typeof fetch
}

const refused = (
  reason: string
): PerformActionResponse => ({
  status: "refused",
  reason,
})

// Checks the token, the run's state, the permission snapshot and the mode,
// then calls the adapter. Every attempt on a live run is journaled with its
// outcome, refusals included. A caller that disconnected (the signal is
// aborted) before the action started has it neither performed nor journaled;
// an action already started finishes and is journaled.
export async function performAction(
  deps: GatewayDeps,
  request: PerformActionRequest,
  signal?: AbortSignal
): Promise<PerformActionResponse> {
  const token = deps.tokens.verify(request.runToken)
  if (!token.ok) return refused(`token ${token.reason}`)
  const { runId, accountId } = token.claims
  const step = `${request.app}.${request.action}`

  const abandoned = () => refused("caller disconnected")
  if (signal?.aborted) return abandoned()

  const journal = (
    outcome: "started" | "succeeded" | "failed" | "refused"
  ) =>
    withSystem(deps.db, "gateway", (scope) =>
      appendRunEvent(scope, {
        runId,
        accountId,
        step,
        outcome,
      })
    )

  const run = await withSystem(
    deps.db,
    "gateway",
    (scope) => getRunForGateway(scope, runId)
  )
  if (
    !run ||
    run.accountId !== accountId ||
    run.status !== "running"
  ) {
    return refused("run is not active")
  }
  if (signal?.aborted) return abandoned()

  const adapter = adapters.find(
    (a) => a.app === request.app
  )
  const kind = adapter?.actions.find(
    (a) => a.id === request.action
  )?.kind
  if (
    !adapter ||
    !kind ||
    !inSnapshot(
      run.permissionSnapshot,
      request.app,
      request.action
    ) ||
    !modeAllows(run.mode, kind)
  ) {
    await journal("refused")
    return refused("action not permitted for this run")
  }

  await journal("started")
  try {
    const credential = await credentialFor(
      deps,
      adapter,
      accountId
    )
    if (credential === "invalid") {
      await journal("failed")
      return {
        status: "failed",
        reason: "connection_invalid",
        message:
          "The connection to this app is missing or no longer valid.",
      }
    }
    const outcome = withoutCredential(
      await adapter.perform({
        action: request.action,
        arguments: request.arguments,
        credential,
        fetch: deps.fetch ?? fetch,
      }),
      credential
    )
    await journal(
      outcome.status === "performed"
        ? "succeeded"
        : outcome.status === "refused"
          ? "refused"
          : "failed"
    )
    if (
      outcome.status === "failed" &&
      outcome.reason === "connection_invalid"
    ) {
      await withSystem(deps.db, "gateway", (scope) =>
        expireConnection(scope, accountId, adapter.app)
      )
    }
    return outcome.status === "failed" &&
      outcome.reason === "service_error"
      ? classifyTransient(outcome, adapter, request.action)
      : outcome
  } catch (error) {
    await journal("failed")
    throw error
  }
}

// An app may echo the credential it was given; whatever an answer
// holds of it is replaced before the answer leaves the gateway.
function withoutCredential<T>(
  outcome: T,
  credential: string | null
): T {
  if (!credential) return outcome
  const text = JSON.stringify(outcome)
  return text.includes(credential)
    ? (JSON.parse(
        text.split(credential).join("[redacted]")
      ) as T)
    : outcome
}

// A transient failure of a read or of an idempotent write may
// be repeated; one of any other write has an unknown outcome and ends the
// run with app_error instead of being repeated.
function classifyTransient(
  outcome: Extract<
    PerformActionResponse,
    { status: "failed" }
  >,
  adapter: GatewayAdapter,
  action: string
): PerformActionResponse {
  const definition = adapter.actions.find(
    (a) => a.id === action
  )
  return definition?.kind === "write" &&
    !definition.idempotent
    ? {
        status: "failed",
        reason: "app_error",
        message:
          "The app did not confirm this change, so it was not repeated.",
      }
    : { ...outcome, retryable: true }
}

// Withdraws the platform access at the app of a connection that the
// account is disconnecting. Only a connection in that state is touched, and
// the credential is read here, by the gateway identity alone. False when
// the app has no revocation or does not confirm it.
export async function revokeConnection(
  deps: GatewayDeps,
  input: { accountId: string; app: string }
) {
  const adapter =
    input.app === "github" && deps.githubClient
      ? githubAdapter(deps.githubClient)
      : undefined
  if (!adapter?.revoke) return false
  const connection = await withSystem(
    deps.db,
    "gateway",
    (scope) =>
      getConnectionForGateway(
        scope,
        input.accountId,
        input.app
      )
  )
  if (connection?.status !== "disconnecting") return false
  try {
    return await adapter.revoke({
      credential: await deps.vault.read(connection.id),
      fetch: deps.fetch ?? fetch,
    })
  } catch {
    return false
  }
}

// The credential of the account's connection to the app, read from the
// vault by the gateway identity alone; null when the app needs none,
// "invalid" when there is no connected connection.
async function credentialFor(
  deps: GatewayDeps,
  adapter: GatewayAdapter,
  accountId: string
) {
  if (!adapter.requiresCredential) return null
  const { connection, disabled } = await withSystem(
    deps.db,
    "gateway",
    async (scope) => ({
      connection: await getConnectionForGateway(
        scope,
        accountId,
        adapter.app
      ),
      // An app an operator disabled has no valid connection
      disabled: (await listDisabledApps(scope)).some(
        (d) => d.app === adapter.app
      ),
    })
  )
  if (
    !connection ||
    connection.status !== "connected" ||
    disabled
  ) {
    return "invalid" as const
  }
  try {
    return await deps.vault.read(connection.id)
  } catch {
    return "invalid" as const
  }
}

// The token a run uses for its actions, issued only for a run that is
// running; it expires with the run time limit.
export async function issueRunToken(
  deps: GatewayDeps,
  runId: string,
  limitMinutes: number,
  now = Date.now()
) {
  const run = await withSystem(
    deps.db,
    "gateway",
    (scope) => getRunForGateway(scope, runId)
  )
  if (!run || run.status !== "running") return null
  return deps.tokens.issue({
    runId,
    accountId: run.accountId,
    expiresAt: now + limitMinutes * 60_000,
  })
}
