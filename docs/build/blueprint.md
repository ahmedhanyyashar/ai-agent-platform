## Repository

One standalone Next.js project with a single `package.json` and plain package scripts. The worker and the gateway are extra entry points built into their own deployables.

```
agent-platform/
  package.json                one package: scripts, packageManager pin
  tsconfig.json               strict TypeScript, path aliases
  next.config.*               Next.js configuration
  eslint.config.mjs           lint rules, including import boundaries between folders
  .prettierrc                 formatting
  .node-version               Node.js LTS line
  .env.example                names of environment variables, no values
  drizzle.config.ts           table and migration configuration
  drizzle/migrations/         generated and hand-written migrations
  src/
    app/                      pages and route handlers of the web application
    components/  hooks/  server/   web application code
    modules/                  domain modules, one folder each
    lib/                      shared code: config, contracts, telemetry, data-access, secrets
    worker/                   scheduler, run orchestration, agent runtime entry point
    gateway/                  action gateway entry point, the only code that handles credentials
  tests/                      end-to-end journeys, accessibility audit, release suites, test support
  ops/                        pipeline and its gates, environments, infrastructure, runbooks
  pnpm-workspace.yaml         build-script approvals of the package manager
  scripts/                    command-line tools (migrations)
  dist/                       the bundled worker and gateway (not committed)
  .vault/                     the development vault (not committed)
```

Files listed in a unit are relative to the repository root. The worker and the gateway are bundled separately and contain only what they import, so the gateway holds no web code.

## Versions

Every dependency is pinned at its stack-default version when the project is scaffolded in SL-1, and the versions are rechecked then. The one project-specific pin is the PostgreSQL major: the latest stable at SL-1, which today is 18, with 19 planned for general availability on 2026-11-19.

## Environment variables

Names only. Secrets are read from the secret vault at start-up, not kept in the environment. `PORT` is the health port of the worker (default 4001) and the listening port of the gateway (default 4002). Command-line tools that only reach the store (migrations) validate `DATABASE_URL` through `loadConfig("migrate")`.

| Application | Variables                                                                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| web         | `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `GATEWAY_URL`, `SECRETS_BACKEND`, `KEY_ID`, `MODEL_PROVIDER`, `MODEL_NAME`, `MODEL_API_KEY`, `LOG_LEVEL`, `TELEMETRY_ENDPOINT`, `IDP_<PROVIDER>_CLIENT_ID` |
| worker      | `DATABASE_URL`, `GATEWAY_URL`, `MODEL_PROVIDER`, `MODEL_NAME`, `MODEL_API_KEY`, `WORKER_ID`, `PORT`, `LOG_LEVEL`, `TELEMETRY_ENDPOINT`                                                            |
| gateway     | `DATABASE_URL` (from SL-7), `PORT`, `SECRETS_BACKEND`, `KEY_ID`, `RUN_TOKEN_KEY_ID`, `LOG_LEVEL`, `TELEMETRY_ENDPOINT`                                                                            |

## Dependency direction

The entry points (the web application, the worker, the gateway) import modules; modules import foundation folders; nothing imports an entry point; no cycle. The layers: config and contracts; telemetry, data-access, secrets and test support; adapters, model-gateway, account and agents; connections, runs, runtime, creation, chat, dashboard and operations; the three entry points. An import a unit picks up after its creating slice is marked `(from SL-n)` on its `Imports` line. Lint rules enforce the direction.

## Part B: the units

## MOD-1 src/lib/config

Purpose: validated environment and configuration shared by every application.
Implements: AD-17.
Owns: environment parsing per application; configuration defaults named after the behavioral parameters (P-1 to P-27) and the budgets and windows left to configuration.
Exports: `loadConfig(app)`, typed parameter defaults.
Files: `src/lib/config/index.ts`; `src/lib/config/env.ts` (validation per application); `src/lib/config/parameters.ts` (defaults).
Imports: none.
Uses: zod.
Seams: `loadConfig` refuses missing or malformed values.
Created by: SL-1. Extended by: SL-5, SL-8, SL-10, SL-12.

## MOD-2 src/lib/contracts

Purpose: the interface contract, event payloads and output format sections as shared validation definitions and types.
Implements: IF-1, IF-2, IF-3, IF-4, IF-5, IF-6, IF-7, IF-8, AD-19.
Owns: resource shapes of the client and operator interfaces, errors with reason codes, run event payloads, typed output format sections, the gateway and model gateway operations.
Exports: one definition per resource and operation; `ReasonCode`; `OutputSection`.
Files: `src/lib/contracts/index.ts`; `src/lib/contracts/errors.ts`; `src/lib/contracts/agents.ts`; `src/lib/contracts/creation.ts`; `src/lib/contracts/connections.ts`; `src/lib/contracts/runs.ts`; `src/lib/contracts/events.ts`; `src/lib/contracts/results.ts`; `src/lib/contracts/chat.ts`; `src/lib/contracts/dashboard.ts`; `src/lib/contracts/plan.ts`; `src/lib/contracts/operator.ts`; `src/lib/contracts/gateway.ts`; `src/lib/contracts/model.ts`.
Imports: none.
Uses: zod.
Seams: each definition accepts valid examples and rejects invalid ones.
Created by: SL-1. Extended by: SL-5, SL-6, SL-7, SL-8, SL-9, SL-10, SL-11, SL-12, SL-13, SL-15, SL-22, SL-23, SL-24, SL-25, SL-26, SL-28.

## MOD-3 src/lib/telemetry

Purpose: correlation ids, structured logs without content or credentials, metrics for the signals of the deployment note.
Implements: QS-15, AD-17.
Owns: logger, correlation context, metric helpers, the redaction filter.
Exports: `createLogger(ctx)`, `withCorrelation(id, fn)`, `recordMetric(name, value, labels)`, `redact(value)`.
Files: `src/lib/telemetry/index.ts`; `src/lib/telemetry/logger.ts`; `src/lib/telemetry/correlation.ts`; `src/lib/telemetry/metrics.ts`; `src/lib/telemetry/redact.ts`.
Imports: MOD-1.
Uses: the observability library chosen in SL-4.
Seams: redaction removes seeded credentials and content fields; correlation ids reach every log entry of a run.
Created by: SL-1. Extended by: SL-4.

## MOD-4 src/lib/data-access

Purpose: the only code that talks to the store. Every call is scoped by account and protected by row policies.
Implements: COMP-15, ENT-1, ENT-2, ENT-3, ENT-4, ENT-5, ENT-6, ENT-7, ENT-8, ENT-9, ENT-10, ENT-11, ENT-12, ENT-13, ENT-14, AD-2, AD-12, AD-18.
Owns: tables `accounts` (ENT-1), `plans` (ENT-13), `usage_counters` (ENT-14), `agents` and `agent_versions` (ENT-2), `skills` (ENT-3), `apps` and `app_actions` (ENT-4), `connections` (ENT-5), `schedules` (ENT-6), `runs` partitioned by creation time (ENT-7), `run_events` partitioned and append only (ENT-8), `results` (ENT-9), `creation_sessions` (ENT-10), `chat_threads` (ENT-11), `chat_messages` partitioned (ENT-12), `notifications`, `operators`, `sign_in_limits` (no account owns a row; grants only), `audit_records`, `model_usage_records`, `idempotency_keys`. Constraints: one non-terminal run per agent by a partial uniqueness constraint; uniqueness of schedule and due time on scheduled runs. Row policies keyed to the account context set per transaction. Runs, run events and chat messages are plain tables until SL-29 partitions them; a run reaches its agent and a run event its run through composite keys that include the account id; run events are append only by grant.
Exports: `withAccount(accountId, fn)`, `withSystem(identity, fn)`, one repository per table group, `claimDueSchedules(batch)`, `startRun(runId)`, `failAbandonedRun(runId)`, `appendRunEvent`, `finishRun`, `takeSignInRequest`, `purgeExpiredSignIns`, `purgeExpired`; from `src/lib/jobs`, `installJobQueue`, `openJobQueue`, `enqueueRun(runId)` and the run queue's options (AD-22).
Files: `drizzle.config.ts` (table generation only); `scripts/migrate.ts`; `src/lib/data-access/errors.ts`; `src/lib/data-access/index.ts`; `src/lib/data-access/client.ts`; `src/lib/data-access/context.ts`; `src/lib/data-access/tables/*.ts` (one per table group); `src/lib/data-access/repositories/*.ts`; `src/lib/jobs/index.ts` (the pg-boss queue: schema install in the migration step, run jobs, the dead-letter queue); `drizzle/migrations/*.sql`, applied in journal order by `pnpm db:migrate`, hand-written ones included: `0000_init.sql`, `0001_account_keys.sql`, `0002_row_policies.sql` (roles `platform_account` and `platform_worker`, grants, policies), `0003_failure_explanation.sql`, and the partition migration of SL-29.
Imports: MOD-1, MOD-2.
Uses: drizzle-orm, drizzle-kit, better-drizzle (repository helpers, used shallowly), a PostgreSQL driver chosen in SL-1, pg-boss.
Seams: two-account isolation through `withAccount`; a run and its job committed together; finished runs cannot be changed.
Created by: SL-1. Extended by: SL-3, SL-5, SL-6, SL-8, SL-9, SL-10, SL-11, SL-12, SL-15, SL-16, SL-22, SL-24, SL-25, SL-26, SL-28, SL-29.

## MOD-5 tests/support

Purpose: shared fixtures and fakes for tests and release suites.
Implements: AD-20, QS-7, QS-8, QS-20.
Owns: test database setup, fake reasoning provider, fake adapter, controllable clock, two-account generator, seeded credentials, the reference prompt set and the adversarial set.
Exports: `testDatabase()`, `fakeProvider()`, `fakeAdapter()`, `clock()`, `twoAccounts()`, `canaries()`.
Files: `tests/support/db.ts`; `tests/support/fake-provider.ts` (SL-8); `tests/support/fake-adapter.ts`; `tests/support/clock.ts` (SL-16); `tests/support/two-accounts.ts`; `tests/support/canaries.ts`; `tests/support/data/reference-prompts.json`; `tests/support/data/adversarial-set.json`.
Imports: MOD-2, MOD-4.
Seams: the fakes behave as the contracts say.
Created by: SL-1. Extended by: SL-3, SL-8, SL-16, SL-30, SL-31, SL-32, SL-34, SL-35.

## MOD-6 src/lib/secrets

Purpose: access to the secret and key management capability, with envelope encryption per connection.
Implements: COMP-16, AD-8.
Owns: storing, reading and destroying connection credentials; run token keys.
Exports: `storeCredential`, `readCredential`, `destroyCredential`, `signRunToken`, `verifyRunToken`.
Files: `src/lib/secrets/index.ts` (with the run token functions); `src/lib/secrets/vault.ts` (interface and the operations each identity may call); `src/lib/secrets/envelope.ts`; `src/lib/secrets/local.ts` (development implementation); `src/lib/secrets/provider.ts` (the chosen provider's adapter, CP-39). The gateway issues run tokens when the worker asks, so the runtime never holds key material (AD-5).
Imports: MOD-1.
Seams: a stored credential is readable only through the gateway identity; destroying a connection destroys its key.
Created by: SL-2. Extended by: SL-21, SL-27.

## MOD-7 src/modules/account

Purpose: sign-in, sessions, timezone, plan, suspension and the deletion pipeline.
Implements: COMP-3, ENT-1, ENT-13, AD-14, IF-1.
Owns: accounts, the allow-list of identities, demo accounts, server-side sessions, the sign-in rate limit (P-26, P-27), plan lookup, deletion progress.
Exports: `completeSignIn`, `createSession`, `limitSignIn`, `revokeSessions`, `getAccount`, `changeTimezone`, `planFor`, `suspend`, `reinstate`, `requestDeletion`.
Files: `src/modules/account/sign-in.ts`; `src/modules/account/oidc.ts`; `src/modules/account/sessions.ts`; `src/modules/account/accounts.ts`; `src/modules/account/timezone.ts`; `src/modules/account/plans.ts`; `src/modules/account/suspension.ts`; `src/modules/account/deletion.ts`; `src/modules/account/demo.ts` (SL-47, SL-48; also the client address and the sign-in limit, SL-53).
Imports: MOD-1, MOD-2, MOD-3, MOD-4.
Uses: `openid-client` (BD-11).
Seams: sign-in with a test provider; revocation on suspension; a deletion that resumes after interruption; the limit's threshold and window.
Created by: SL-5. Extended by: SL-17, SL-25, SL-26, SL-27, SL-47, SL-48, SL-53.

## MOD-8 src/modules/agents

Purpose: agent configuration, skills, versions and lifecycle.
Implements: COMP-4, ENT-2, ENT-3.
Owns: saving with validation, immutable versions, listing, pause, resume, delete, the needs-connection derivation.
Exports: `saveAgent`, `listAgents`, `getAgent`, `pauseAgent`, `resumeAgent`, `deleteAgent`, `versionsOf`, `needsConnection`.
Files: `src/modules/agents/save.ts`; `src/modules/agents/read.ts` (list, get, versions); `src/modules/agents/lifecycle.ts` (SL-18); `src/modules/agents/needs-connection.ts` (apps missing a connection, used by the run guards in SL-11).
Imports: MOD-1, MOD-2, MOD-3, MOD-4.
Seams: a save creates a version; an empty required field is refused with the field named.
Created by: SL-9. Extended by: SL-18, SL-21.

## MOD-9 src/modules/creation

Purpose: creation sessions from a prompt to a validated draft.
Implements: COMP-5, ENT-10.
Owns: sessions, clarification, draft generation and validation, discard and expiry.
Exports: `startSession`, `nextQuestion`, `answer`, `getDraft`, `saveDraft`, `discard`.
Files: `src/modules/creation/sessions.ts`; `src/modules/creation/clarify.ts`; `src/modules/creation/draft.ts`; `src/modules/creation/limits.ts`; `src/modules/creation/expiry.ts`; `src/modules/creation/templates.ts` (SL-49).
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-8, MOD-11, MOD-12.
Seams: clarification stops at the limit; an invalid draft is never returned; saving creates the agent and closes the session together.
Created by: SL-10. Extended by: SL-29, SL-49.

## MOD-10 src/modules/adapters

Purpose: the connector contract, the catalog of actions and one adapter per app.
Implements: IF-2, QS-10, QS-14.
Owns: action definitions marked read or write with the permission each needs, the scope calculator, the conformance kit, the adapters of the initial catalog.
Exports: `Adapter`, `catalog`, `scopesFor(skills)`, `runConformanceKit(adapter)`.
Files: `src/modules/adapters/contract.ts`; `src/modules/adapters/catalog.ts`; `src/modules/adapters/permissions.ts`; `src/modules/adapters/kit/*.ts`; `src/modules/adapters/adapters/github.ts` (first, confirmed by SP-5); `slack.ts` and `notion.ts` (SL-41); `src/modules/adapters/sample/mail.ts`, `documents.ts`, `chat.ts`, `seed.ts`, `define.ts` and `index.ts` (simulated apps over seeded data, SL-47); release 2: `gmail.ts`, `outlook.ts`, `google-calendar.ts`, `google-docs.ts`, `reddit.ts` (SL-51).
Imports: MOD-1, MOD-2.
Seams: every adapter passes the same kit; requested permissions equal those derived from skills.
Created by: SL-6. Extended by: SL-41, SL-47, SL-51.

## MOD-11 src/modules/connections

Purpose: authorization flows and connection lifecycle.
Implements: COMP-6, ENT-4, ENT-5.
Owns: catalog reads, starting and completing authorization, status changes, disconnect and reauthorize.
Exports: `listApps`, `startAuthorization`, `completeAuthorization`, `disconnect`, `reauthorize`, `statusOf`.
Files: `src/modules/connections/catalog.ts`; `src/modules/connections/authorize.ts` (start, complete, list apps); `src/modules/connections/disconnect.ts`; `src/modules/connections/reauthorize.ts`; `src/modules/connections/scopes.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-6, MOD-7, MOD-10.
Seams: denial creates no connection; no credential leaves the vault.
Created by: SL-6. Extended by: SL-21.

## MOD-12 src/modules/model-gateway

Purpose: the single path to the reasoning service, which is any Vercel AI SDK language model (`ai`, with `@ai-sdk/openai`, `@ai-sdk/anthropic` or `@ai-sdk/google`).
Implements: COMP-14, IF-3, IF-8.
Owns: generation calls over `generateText` (actions offered as AI SDK tools without executors, structured answers through `Output.object` with the caller's Zod schema), streamed answers over `streamText`, the model chosen by configuration, budgets, usage records read from the SDK's token usage, redaction of prompts, the run's abort signal and time limits treated as transient failures.
Exports: `generate(request)`, `streamAnswer(request)`, `modelFromConfig(config)`, `budgetFor(run)`.
Files: `src/modules/model-gateway/generate.ts`; `src/modules/model-gateway/stream.ts`; `src/modules/model-gateway/model.ts` (the provider from `MODEL_PROVIDER`, `MODEL_NAME` and `MODEL_API_KEY`; none without all three); `src/modules/model-gateway/calls.ts` (actions as tools); `src/modules/model-gateway/budgets.ts`; `src/modules/model-gateway/metering.ts`; `src/modules/model-gateway/redaction.ts`; `src/modules/model-gateway/timeouts.ts`; `src/modules/model-gateway/types.ts`. Tests use the AI SDK's `MockLanguageModelV4` from `ai/test`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4.
Seams: a timeout is transient; a budget stops a call; every call writes a usage record.
Created by: SL-8. Extended by: SL-40.

## MOD-13 src/modules/runs

Purpose: schedules, due claims and the run state machine.
Implements: COMP-7, COMP-8, ENT-6, ENT-7, ENT-8, ENT-9, ENT-14, AD-4, AD-22.
Owns: schedule validation and evaluation, the scheduler tick and reconciliation, run guards, queueing and quota counting, claiming the run of a job, failing the run of a dead job, retries, cancellation, result validation, the event journal.
Exports: `setSchedule`, `dueTimes`, `tick`, `reconcile`, `requestRun`, `claimRun`, `failDeadRun`, `finishRun`, `cancelRun`, `validateResult`.
Files: `src/modules/runs/schedule/set.ts` (set, clear, preview); schedule validation and evaluation are the foundation folder `src/lib/schedule/` (`validate.ts`, `evaluate.ts`, `describe.ts`), because the agent save and the scheduler both use them; `src/modules/runs/schedule/tick.ts`; `src/modules/runs/schedule/reconcile.ts`; `src/modules/runs/guards.ts`; `src/modules/runs/queue.ts` (request, idempotency and quota counting); `src/modules/runs/execute.ts` (claiming, executing and failing a dead run); `src/modules/runs/retry.ts`; `src/modules/runs/cancel.ts`; `src/modules/runs/results.ts`; `src/modules/runs/events.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-7 (from SL-11), MOD-8 (from SL-11).
Seams: every guard; a crash and a duplicate scheduler instance; a job retried or dead-lettered; a finished run staying unchanged.
Created by: SL-1. Extended by: SL-11, SL-12, SL-13, SL-15, SL-16, SL-17, SL-18, SL-19, SL-20, SL-25.

## MOD-14 src/modules/runtime

Purpose: executes one run.
Implements: COMP-9, IF-7.
Owns: building context from a configuration version, the step loop, requesting actions through the gateway client, assembling output sections, per-run budgets; browsing in release 2.
Exports: `executeRun(run, deps)`.
Files: `src/modules/runtime/loop.ts`; `src/modules/runtime/context.ts`; `src/modules/runtime/gateway-client.ts`; the per-run budget is enforced by the model gateway (P-22); `src/modules/runtime/browsing/*.ts` (release 2).
Imports: MOD-1, MOD-2, MOD-3, MOD-12 (from SL-12).
Seams: a refused action is journaled; an unknown outcome is not repeated.
Created by: SL-1. Extended by: SL-12, SL-13, SL-19, SL-45.

## MOD-15 src/modules/chat

Purpose: read-only conversation with an agent about its work.
Implements: COMP-11, ENT-11, ENT-12.
Owns: threads, messages, answering from configuration and the recorded run as a stream of UI message chunks, read-only runs for reading from apps, declining write requests.
Exports: `openThread`, `streamMessage`.
Files: `src/modules/chat/threads.ts`; `src/modules/chat/answer.ts`; `src/modules/chat/decline.ts`; `src/modules/chat/context.ts`; `src/modules/chat/read-run.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-8, MOD-12.
Seams: a write request is declined and nothing changes in any app.
Created by: SL-24.

## MOD-16 src/modules/dashboard

Purpose: read models, notifications and the briefing.
Implements: COMP-12.
Owns: attention items, counts, latest results, upcoming runs, notifications until viewed, the briefing.
Exports: `summaryFor`, `notificationsFor`, `markViewed`, `briefingFor`.
Files: `src/modules/dashboard/notifications.ts`; `src/modules/dashboard/summary.ts`; `src/modules/dashboard/attention.ts`; `src/modules/dashboard/briefing.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-12, MOD-13.
Seams: the briefing states only facts present in run records.
Created by: SL-22. Extended by: SL-23.

## MOD-17 src/modules/operations

Purpose: operator functions that never expose content.
Implements: COMP-13.
Owns: the service view, metadata lookup, suspension and reinstatement with a reason, the audit trail, disabling an app.
Exports: `serviceView`, `lookupAccount`, `suspendAccount`, `reinstateAccount`, `auditTrail`, `disableApp`.
Files: `src/modules/operations/service-view.ts`; `src/modules/operations/lookup.ts`; `src/modules/operations/suspension.ts`; `src/modules/operations/audit.ts`; `src/modules/operations/apps.ts`; `src/modules/operations/support.ts` (open support items, SL-28).
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-7, MOD-13.
Seams: lookups never return result or chat content; every action writes an audit record.
Created by: SL-26. Extended by: SL-28.

## MOD-18 src/gateway

Purpose: the action gateway process.
Implements: COMP-10, IF-7.
Owns: verifying run tokens, the permission snapshot check, dispatch to adapters, the intent and outcome journal, run and read-only modes.
Exports: an HTTP service with `POST /actions` and `GET /health`.
Files: `src/gateway/main.ts`; `src/gateway/server.ts`; `src/gateway/auth.ts`; `src/gateway/snapshot.ts`; `src/gateway/perform.ts`; `src/gateway/modes.ts`; `src/gateway/health.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-6 (from SL-7), and from MOD-10 only the adapter contract and the adapter files (never the catalog or connection code).
Seams: an out-of-snapshot action is refused and journaled; an expired or cancelled run's token is refused; the gateway bundle imports nothing from the web code.
Created by: SL-1. Extended by: SL-4, SL-7, SL-21, SL-45.

## MOD-19 src/worker

Purpose: the process that schedules and executes runs.
Implements: COMP-7, COMP-8, COMP-9.
Owns: the scheduler loop, the run job workers (runs and dead letters), run execution, the purge.
Exports: a long-running process with a health endpoint.
Files: `src/worker/main.ts`; `src/worker/scheduler-loop.ts` (SL-16); `src/worker/run-jobs.ts`; `src/worker/run-executor.ts`; `src/worker/purge.ts`; `src/worker/health.ts`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-12 (from SL-12), MOD-13, MOD-14.
Seams: crash and restart; two instances at once.
Created by: SL-1. Extended by: SL-4, SL-12, SL-16, SL-29.

## MOD-20 src (Next.js application)

Purpose: the Next.js application serving the client and the platform API.
Implements: COMP-1, COMP-2, IF-5, IF-6, AD-16.
Owns: pages, route handlers, request middleware, live streams, components and hooks.
Exports: the application.
Files: `src/app/layout.tsx`; `src/app/globals.css` (Tailwind and the theme tokens of the design system); `postcss.config.mjs`; `components.json`; `src/lib/utils.ts`; `src/components/ui/*` (stock shadcn/ui components: button, input, textarea, label, card, badge, alert; more are added as screens need them); `src/components/theme-provider.tsx`; `src/app/(app)/page.tsx` (starts the no-op run until the dashboard replaces it). Pages: `src/app/(public)/sign-in/page.tsx` (SRF-1); `src/app/(public)/privacy/page.tsx` (SRF-14); `src/app/(app)/page.tsx` (SRF-2); `agents/page.tsx` (SRF-5); `agents/new/page.tsx` (SRF-3); `agents/new/[sessionId]/page.tsx` (SRF-4); `agents/[agentId]/page.tsx` (SRF-6); `agents/[agentId]/chat/page.tsx` (SRF-7); `runs/page.tsx` (SRF-8); `runs/[runId]/page.tsx` (SRF-9); `apps/page.tsx` (SRF-10); `account/page.tsx` (SRF-11); `notifications/page.tsx` (SRF-12); `src/app/operator/**/page.tsx` (SRF-13). Route handlers under `src/app/api/v1/`: `auth/*`, `account`, `agents`, `agents/[id]` (read, change, delete), `agents/[id]/pause`, `agents/[id]/resume`, `agents/[id]/versions`, `agents/[id]/schedule`, `schedule/due-times`, `creation-sessions` (start, answers, draft, save, discard, cancel, events), `apps`, `connections` (start, callback, delete), `runs` (list, request), `runs/[id]` (read, cancel, events, stream), `agents/[id]/chat`, `dashboard`, `notifications`, `plan`, `operator/*`. Server code: `src/server/middleware.ts` (session and account context); `context.ts`; `rate-limit.ts` (`withSignInLimit`: 429 with Retry-After on the sign-in and demo routes); `errors.ts`; `streams.ts`. Components: `AppShell`, `PrimaryNav`, `NotificationsIndicator`, `AttentionList`, `CountsBar`, `Briefing`, `LatestResults`, `UpcomingRuns`, `PromptForm`, `ClarificationStep`, `GenerationProgress`, `DraftForm`, `SkillList`, `RequiredApps`, `OutputFormatEditor`, `SchedulePicker`, `AgentCard`, `AgentList`, `RunHeader`, `FailurePanel`, `EventTimeline`, `ResultSections`, `ChatThread`, `AppCard`, `UsageMeter`, `DeleteAccountDialog`, `ServiceView`, `AccountLookup`, `SuspendForm`, `AuditTrail`, and the shared `ConfirmDialog`, `StatusBadge`, `StateBlock`, `Banner`, `LoadingPlaceholder`. Hooks: `useRunEvents(runId)`, `useAccountStream()`, `useCreationSession(sessionId)`, `useUnsavedGuard()`, `useScheduleSummary(schedule)`, `useNotifications()`, `useChat` (from `@ai-sdk/react`, over the chat route), `usePlan()`, `useSessionExpiry()`.
Imports: MOD-1, MOD-2, MOD-3, MOD-4, MOD-7 (from SL-5), MOD-8 (from SL-9), MOD-9 (from SL-10), MOD-11 (from SL-6), MOD-13, MOD-15 (from SL-24), MOD-16 (from SL-22), MOD-17 (from SL-26).
Uses: next, react, react-dom, zod, tailwindcss, shadcn/ui (radix-ui, class-variance-authority, lucide-react).
Seams: every route through HTTP with a test session; a generated two-account test per route; the browser journeys.
Created by: SL-1. Extended by: SL-4, SL-5, SL-6, SL-9, SL-10, SL-11, SL-13, SL-14, SL-15, SL-17, SL-18, SL-20, SL-21, SL-22, SL-23, SL-24, SL-25, SL-26, SL-27, SL-28, SL-30, SL-47, SL-49, SL-50, SL-53.

## MOD-21 ops

Purpose: pipeline, environments, infrastructure and runbooks.
Implements: AD-15, AD-20.
Owns: the pipeline stages and gates, environment configuration, infrastructure for the chosen provider, runbooks.
Exports: none.
Files: `ops/pipeline/stages.json`; `ops/pipeline/gates/` (`secret-scan.ts`, `endpoint-scan.ts`; later the credential scan and audits); `ops/environments/development.json` and `staging.json` (per application, the fixed variables and the names supplied at start-up); `ops/infra/` (provider-dependent, CP-39); `ops/runbooks/*.md`.
Imports: none.
Seams: the pipeline fails on a secret in source and on a failing gate.
Created by: SL-1. Extended by: SL-2, SL-36, SL-42.

## MOD-22 tests

Purpose: end-to-end journeys and the release suites.
Implements: AD-20, QS-3, QS-12, QS-18.
Owns: browser journeys, the accessibility audit, the generated isolation tests, the credential scan, the adversarial suite, the load and burst runs, the failure drills.
Exports: none.
Files: `tests/integration/*.integration.test.ts` (cross-module paths against the test database); `tests/e2e/journeys/*.spec.ts`; `tests/e2e/accessibility/*.spec.ts`; `tests/suites/isolation.generated.test.ts`; `tests/suites/credential-scan.test.ts`; `tests/suites/adversarial.test.ts`; `tests/load/*`; `tests/drills/*`.
Imports: MOD-5.
Seams: each suite fails when the thing it protects is removed.
Created by: SL-5. Extended by: SL-14, SL-30, SL-31, SL-32, SL-33, SL-36, SL-37, SL-38, SL-46.

## Part C: the planned history

One commit point per slice in build order, two for the skeleton. These are intended points; commits are made only when told to. A tag marks each increment's end.

## CP-1 SL-1 Scaffold the project

Message: SL-1: scaffold project, config, contracts and pipeline.
Slice: SL-1.
Touches: MOD-1, MOD-2, MOD-21.

## CP-2 SL-1 Walking skeleton end to end

Message: SL-1: no-op run through worker, gateway, store and live stream.
Slice: SL-1.
Touches: MOD-3, MOD-4, MOD-5, MOD-13, MOD-14, MOD-18, MOD-19, MOD-20.

## CP-3 SL-3 Isolation in the data layer

Message: SL-3: account-scoped data access with row policies and generated tests.
Slice: SL-3.
Touches: MOD-4, MOD-5.

## CP-4 SL-4 Telemetry baseline

Message: SL-4: correlation ids, structured logs, observability library.
Slice: SL-4.
Touches: MOD-3, MOD-18, MOD-19, MOD-20.

## CP-5 SL-2 Vault, environments and pipeline gates

Message: SL-2: vault access, run tokens, environment files, pipeline gates.
Slice: SL-2.
Touches: MOD-6, MOD-21.
Tag: inc-1.

## CP-6 SL-5 Sign-in and sessions

Message: SL-5: external sign-in and server-side sessions.
Slice: SL-5.
Touches: MOD-7, MOD-20, MOD-22.

## CP-7 SL-9 Agent module

Message: SL-9: save, list and edit agents with versions.
Slice: SL-9.
Touches: MOD-8, MOD-20.

## CP-8 SL-6 App catalog and first adapter

Message: SL-6: catalog, authorization flow and the GitHub adapter.
Slice: SL-6.
Touches: MOD-10, MOD-11, MOD-20.

## CP-9 SL-7 Action gateway enforcement

Message: SL-7: permission snapshot, run tokens and journal.
Slice: SL-7.
Touches: MOD-18.

## CP-10 SL-8 Model gateway

Message: SL-8: metering, budgets, redaction and transient handling.
Slice: SL-8.
Touches: MOD-12, MOD-5.

## CP-11 SL-10 Creation

Message: SL-10: prompt to validated draft with clarification.
Slice: SL-10.
Touches: MOD-8, MOD-9, MOD-20.

Also contains the agent list and agent detail screens (SRF-5, SRF-6) with edit and save over the SL-9 API, and a browser check of create and edit.

## CP-12 SL-11 Run request and guards

Message: SL-11: guards, refusals, queueing and quota counting.
Slice: SL-11.
Touches: MOD-13, MOD-20.

## CP-13 SL-12 Run execution

Message: SL-12: claims, leases, runtime loop, journal and time limit.
Slice: SL-12.
Touches: MOD-13, MOD-14, MOD-19.

## CP-14 SL-13 Results

Message: SL-13: result validation and typed sections.
Slice: SL-13.
Touches: MOD-13, MOD-14, MOD-20.

## CP-15 SL-14 Live run view

Message: SL-14: live events, resume and failure panel.
Slice: SL-14.
Touches: MOD-20, MOD-22.

## CP-16 SL-7 Adapter perform path in the gateway

Message: SL-7: adapters perform actions through the gateway with the credential from the vault.
Slice: SL-7.
Touches: MOD-6, MOD-10, MOD-18.

Contains the `perform` operation of the adapter contract, the adapters linked into the gateway (the fake adapter and GitHub, whose credential the gateway reads with its vault identity), the failure outcomes that end a run with connection_invalid, app_error or service_error, and the conformance checks both pass. The sample apps' adapters (SL-47) use the same path with no credential. Placed before the sample workspace, the first slice whose demo performs actions on adapters; the GitHub calls are exercised against a fake transport.

## CP-17 SL-47 Sample workspace and demo accounts

Message: SL-47: sample apps over seeded data and Try the demo.
Slice: SL-47.
Touches: MOD-7, MOD-10, MOD-20.

## CP-18 SL-49 Templates

Message: SL-49: four templates that run on the sample workspace.
Slice: SL-49.
Touches: MOD-9, MOD-20.
Tag: inc-2.

## CP-19 SL-15 Schedules

Message: SL-15: set, validate, clear and show schedules.
Slice: SL-15.
Touches: MOD-13, MOD-20.

## CP-20 SL-16 Scheduler

Message: SL-16: due claims, skips, missed window and reconciliation.
Slice: SL-16.
Touches: MOD-13, MOD-19, MOD-5.

## CP-21 SL-17 Timezone and daylight changes

Message: SL-17: timezone change and daylight handling.
Slice: SL-17.
Touches: MOD-7, MOD-13, MOD-20.

## CP-22 SL-18 Pause, resume and delete

Message: SL-18: pause, resume and delete with queued-run cancellation.
Slice: SL-18.
Touches: MOD-8, MOD-13, MOD-20.

## CP-23 SL-19 Retries and side-effect safety

Message: SL-19: retries only for steps safe to repeat.
Slice: SL-19.
Touches: MOD-13, MOD-14.

## CP-24 SL-20 Cancel and run list

Message: SL-20: cancel runs and list runs with filters.
Slice: SL-20.
Touches: MOD-13, MOD-20.

## CP-25 SL-21 Connection lifecycle

Message: SL-21: expiry, revocation, disconnect, reauthorize.
Slice: SL-21.
Touches: MOD-6, MOD-8, MOD-11, MOD-18, MOD-20.

## CP-26 SL-22 Notifications

Message: SL-22: in-product notifications until viewed.
Slice: SL-22.
Touches: MOD-4, MOD-16, MOD-20.

## CP-27 SL-23 Dashboard

Message: SL-23: attention items, counts, briefing, results and upcoming runs.
Slice: SL-23.
Touches: MOD-16, MOD-20.

## CP-28 SL-24 Agent chat

Message: SL-24: read-only chat.
Slice: SL-24.
Touches: MOD-15, MOD-20.
Tag: inc-3.

## CP-29 SL-25 Usage limits

Message: SL-25: plan view, quota refusals, monthly reset, daily run cap.
Slice: SL-25.
Touches: MOD-7, MOD-13, MOD-20.

## CP-30 SL-26 Suspension and reinstatement

Message: SL-26: suspend and reinstate accounts.
Slice: SL-26.
Touches: MOD-7, MOD-17, MOD-20.

## CP-31 SL-27 Account deletion pipeline

Message: SL-27: account deletion with run cancellation.
Slice: SL-27.
Touches: MOD-6, MOD-7, MOD-20.

## CP-32 SL-28 Operator console

Message: SL-28: service view, lookup, audit, app disabling, support count and sign-up pause.
Slice: SL-28.
Touches: MOD-7, MOD-17, MOD-20.

## CP-32a BD-33 Read-only chat runs

Message: BD-33: chat answers read from connected apps through a worker-run read-only run.
Slice: BD-33.
Touches: MOD-12, MOD-13, MOD-14, MOD-20.

## CP-33 SL-29 Retention and purge

Message: SL-29: time-partitioned purge and session expiry.
Slice: SL-29.
Touches: MOD-4, MOD-9, MOD-19.

## CP-34 SL-48 Demo account expiry

Message: SL-48: delete demo accounts after their lifetime.
Slice: SL-48.
Touches: MOD-7, MOD-19.
Tag: inc-4.

## CP-35 SL-41 Connector kit and remaining adapters

Message: SL-41: conformance kit and the Slack and Notion adapters.
Slice: SL-41.
Touches: MOD-10.

## CP-36 SL-30 Isolation suite

Message: SL-30: generated two-account tests for every route.
Slice: SL-30.
Touches: MOD-5, MOD-20, MOD-22.

## CP-37 SL-31 Credential scan

Message: SL-31: seeded credential scan.
Slice: SL-31.
Touches: MOD-5, MOD-22.

## CP-38 SL-32 Adversarial suite

Message: SL-32: planted-instruction suite.
Slice: SL-32.
Touches: MOD-5, MOD-22.

## CP-39 SL-2 Hosting provider and staging

Message: SL-2: provider vault adapter, infrastructure, staging deployment.
Slice: SL-2.
Touches: MOD-6, MOD-21.

Contents: `src/lib/secrets/provider.ts`, `ops/infra/`, the staging stages of `ops/pipeline/stages.json` (apply migrations, deploy, endpoint scan) and the no-op run shown on staging. The gateway has no public address or route in the infrastructure code, and the staging checks fail if it answers from outside the private network (BD-32). Placed after the provider is chosen (SP-11), before the first checkpoint that needs a hosted environment (SL-33 runs against staging).

## CP-40 SL-33 Load and burst test

Message: SL-33: planned-scale and round-time burst runs.
Slice: SL-33.
Touches: MOD-22.

## CP-41 SL-34 Draft evaluation set

Message: SL-34: reference prompt evaluation.
Slice: SL-34.
Touches: MOD-5.

## CP-42 SL-35 Briefing faithfulness check

Message: SL-35: briefing statements checked against records.
Slice: SL-35.
Touches: MOD-5.

## CP-43 SL-36 Availability and recovery drills

Message: SL-36: failover, restore and crash drills.
Slice: SL-36.
Touches: MOD-21, MOD-22.

## CP-44 SL-37 Accessibility audit

Message: SL-37: automated audit and manual passes.
Slice: SL-37.
Touches: MOD-22.

## CP-45 SL-38 Browser and narrow-screen matrix

Message: SL-38: browser and narrow-width journeys.
Slice: SL-38.
Touches: MOD-22.

## CP-46 SL-40 Cost measurement

Message: SL-40: cost per run measured, budgets tuned.
Slice: SL-40.
Touches: MOD-12.
Tag: inc-5.

## CP-47 SL-50 Privacy notice and terms

Message: SL-50: privacy notice and terms pages.
Slice: SL-50.
Touches: MOD-20.

## CP-48 SL-42 Operational readiness

Message: SL-42: runbooks and alerts.
Slice: SL-42.
Touches: MOD-21.
Tag: inc-6.

## CP-49 SL-45 Browsing sandbox

Message: SL-45: browsing for agents behind a switch.
Slice: SL-45.
Touches: MOD-14, MOD-18.

## CP-50 SL-51 Google and Outlook adapters

Message: SL-51: the release 2 adapters.
Slice: SL-51.
Touches: MOD-10.

## CP-51 SL-46 Release 2 suites

Message: SL-46: adversarial and credential suites extended to browsing.
Slice: SL-46.
Touches: MOD-22.
Tag: inc-7.

No commit: SL-39, SL-43, SL-44. These produce records only: the learnability result, the provider sign-off and the release review.

Reviewed against: 7c46060
