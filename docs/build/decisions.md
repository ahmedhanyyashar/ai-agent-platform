## BD-1 Skeleton adapter lives in the gateway

Status: accepted

Context: the walking skeleton calls a fake adapter through the action gateway (SL-1), locally and in staging. The adapters unit (MOD-10) is created later (SL-6), and the test support folder is not part of any deployable.

Options: (1) the gateway imports the test fake from `tests/support`; (2) a minimal adapter file in the gateway, re-exported by the test support; (3) create MOD-10 early.

Decision: option 2. The adapter is `src/gateway/fake-adapter.ts`; `tests/support/fake-adapter.ts` re-exports it. SL-6 moves it into MOD-10 as the connector test kit's reference adapter.

Reason: the deployed gateway imports nothing from tests, and no later unit is created early.

Reverse: move the file into MOD-10 and point both imports at it.

## BD-2 One configuration layer with an environment factory per application

Status: accepted

Context: three applications (web, worker, gateway) read different variables.

Decision: `src/lib/config` holds one validation schema per application, built with Zod through the environment package, and `loadConfig(app)` returns the validated environment with the behavioral parameters. No other file reads `process.env`.

Reason: one place to see and test every variable; a missing or malformed value stops the boot of that application only.

## BD-3 Test projects by file name

Status: accepted

Context: tests of three kinds run with different environments.

Decision: three Vitest projects: `unit` (`*.test.ts`, Node), `component` (`*.test.tsx`, a DOM environment, shared setup file) and `integration` (`*.integration.test.ts`, Node, needs the test database). `pnpm test` runs unit and component; `pnpm test:integration` runs integration.

Reason: the default test command needs no database, and a test's kind is visible from its name.

## BD-4 PostgreSQL driver and bundling of the two services

Status: accepted

Context: SL-1 chooses the driver and the build step that produces the worker and gateway deployables (AD-17).

Decision: `pg` with `drizzle-orm`; migrations are applied by `pnpm db:migrate` (`scripts/migrate.ts`) from the `drizzle/migrations` journal, hand-written migrations included. `esbuild` bundles `src/worker/main.ts` and `src/gateway/main.ts` with their dependencies into `dist/worker/main.mjs` and `dist/gateway/main.mjs`; a test lists the gateway bundle's inputs and fails on any web code, framework or module.

Reason: the most widely used driver, supported by the ORM; a bundle that lists its inputs makes the gateway boundary checkable.

## BD-5 One fixed account stands in for the session

Status: accepted

Context: sign-in arrives with SL-5, but the skeleton run needs an account and an agent.

Decision: `src/server/context.ts` acts for one fixed account that owns one fixed agent, created on first use. SL-5 replaces it with the session's account context.

Reason: the request path already takes its account from a context, never from client input.

## BD-6 Listening ports

Status: accepted

Context: the worker serves a health endpoint and the gateway serves actions; the three applications run side by side locally.

Decision: `PORT` in the worker and gateway environments, defaulting to 4001 and 4002; the web application keeps the Next.js port.

Reason: no collision between the local processes, and a platform can set the port.

## BD-7 Account and system contexts switch role inside a transaction

Status: accepted

Context: row policies (AD-2) must apply on a pooled connection that logs in as the migration owner.

Decision: `withAccount(db, accountId, fn)` and `withSystem(db, identity, fn)` open a transaction, `set local role` to `platform_account` or the identity's role, and for an account set `app.account_id` for that transaction. Repositories take the context they are given and nothing else. The policies, roles and grants are the hand-written migration `0002_row_policies.sql`, kept in the drizzle journal so `pnpm db:migrate` applies them. Runs and run events reach their agent and run through composite keys that include the account id, so a foreign key cannot cross accounts.

Reason: the role switch ends with the transaction, so a pooled connection never keeps a context; the store refuses what the repository would let through.

## BD-8 Logs by the platform logger, metrics through OpenTelemetry

Status: accepted

Context: SL-4 chooses the observability library; logs must carry correlation ids and no content or credentials.

Decision: logs are JSON lines written by `createLogger`, which adds the correlation ids of the request or run in progress and passes every field through `redact` before writing; the log platform collects standard output. Metrics use `@opentelemetry/api` and `@opentelemetry/sdk-metrics`, exported over OTLP when `TELEMETRY_ENDPOINT` is set and doing nothing when it is not. The reason code of a failed run maps to one plain-language explanation in `src/lib/contracts/errors.ts`, stored with the run.

Reason: a vendor-neutral standard for metrics keeps the provider open (AD-15), and one redaction point sits on the only path to a log line.

## BD-9 Vault identities, the development vault and the pipeline gates

Status: accepted

Context: AD-8 asks for envelope encryption and distinct access identities; the deployment provider is chosen in SP-11.

Decision: `src/lib/secrets` wraps a vault interface with two identities, `connections` (store, destroy) and `gateway` (read, key); a call outside an identity's operations throws. A credential is sealed with AES-256-GCM under its own data key, wrapped by the key encryption key named by `KEY_ID`, with the connection id as authenticated context; destroying the entry destroys its data key. The development backend keeps these files under `.vault/`, which is never committed. `SECRETS_BACKEND=provider` selects the provider adapter, which is written once the provider is chosen. Run tokens are HMAC-signed claims (run, account, expiry) with the key `RUN_TOKEN_KEY_ID`. `ops/environments/*.json` list per application the fixed variables and the names supplied at start-up; a test loads each through `loadConfig`. `pnpm scan:secrets` fails on credential patterns in any tracked or untracked file outside the local stack and the tests; `pnpm scan:endpoints <address>` fails on a public address that is not https or that serves plain http.

Reason: access limits are checked in one place, and the gates run without a provider.

## BD-10 Provider-dependent work of SL-2 is placed before the load test, the first step that needs a hosted environment

Status: accepted

Context: the hosting provider (SP-11) is not chosen, and the provider adapter, infrastructure and staging deployment depend on it.

Decision: CP-5 holds the vault, run tokens, environment files, secret and endpoint scans and pipeline gates, and closes inc-1. The provider adapter (`src/lib/secrets/provider.ts`), `ops/infra/`, the staging stages and the staged no-op run form CP-39, placed before the load test, the first step that needs a hosted environment.

Reason: the provider-free part is complete and testable now, and the choice stays open until staging is needed.

## BD-11 OpenID Connect through openid-client, sessions kept in the store

Status: accepted

Context: SL-5 needs external sign-in (IF-1) and server-side revocable sessions (SP-7).

Decision: providers are OpenID Connect issuers listed in `AUTH_PROVIDERS`; `openid-client` runs discovery, the authorization code flow with a proof key, and checks state, nonce and the identity token. A provider is a port (`IdentityProvider`), so tests use a fake. The flow's state, nonce and verifier travel in a short-lived HttpOnly cookie. The allow-list is `ALLOWED_IDENTITIES` (`provider:email`, verified address only); a listed identity is linked by its provider subject on first sign-in. A session is a random token in an HttpOnly cookie; the store holds its SHA-256, a last-seen time and a revocation time, and ends it after P-19 idle days or P-20 days in total. Sign-in and session lookup run as the `auth` system identity (role `platform_auth`), since no account is known yet; an account context reads only its own rows. Every route and page of the signed-in area resolves the session to an account context.

Reason: a maintained client covers the flow checks, the store keeps revocation immediate, and configuration keeps providers and the allow-list out of code.

## BD-12 Agent versions are an append-only table, skills and schedule follow later

Status: accepted

Decision: `agent_versions` holds one immutable row per saved configuration (name, image, description, objective, instructions, output format); the agent row keeps the current version number, name, image and status. An account may read and add version rows, never change or delete them. A save locks the agent row and writes the next number. Skills and a schedule description join the version with creation (SL-10); the schedule takes a structure in SL-15, and a run records the version in SL-11.

Reason: immutability is enforced by grants, and the lock makes concurrent saves safe.

## BD-13 The agent list and edit screens are built with creation

Status: accepted

Decision: SRF-5 and SRF-6 are delivered in the SL-10 checkpoint (CP-11), with a browser check of create and edit; the SL-9 checkpoint (CP-7) holds the API and its cross-module test.

Reason: the draft review of creation saves into the same form, so one build serves both screens.

## BD-14 The first adapter is GitHub over OAuth, public repositories only

Status: accepted

Decision: the GitHub adapter declares read and write actions with a permission each; reading public data needs no scope and writing needs `public_repo`, because the provider has no read-only scope for private repositories. The authorization flow keeps its state in a short-lived HttpOnly cookie. A connection row holds the app, permissions and status; the credential goes to the vault under the connection id in the same transaction, so a vault failure leaves no connection. An app whose client credentials are not configured is listed as unavailable. Connecting without named actions requests the read actions only.

Reason: least privilege (BR-26) with the narrowest scope the provider offers, and no state where a connection exists without its credential.

## BD-15 The gateway journals every action attempt and issues run tokens from the store

Status: accepted

Decision: the gateway connects to the store as its own role (`platform_gateway`: read runs, read and append run events). A worker asks `POST /run-tokens` for a token when a run starts; the gateway issues one only for a run that is running, signs it with the key only the gateway identity reads, and sets its expiry to the run time limit. `POST /actions` checks the signature and expiry, that the run is still running and belongs to the token's account, that `app.action` is in the run's permission snapshot (`runs.permission_snapshot`, fixed at request time) and that a read-only run does not write; it then journals started and the outcome, and a refusal is journaled as `refused`. The worker journals only a failure to reach the gateway. Until skills exist the snapshot is `fake.noop`. Adapters in the gateway are linked from `src/gateway`, because its bundle may not import `src/modules`; the GitHub adapter joins there when a real action is performed.

The token request carries the worker credential, a vault key that only the worker and gateway identities can read, compared in constant time; a missing or wrong credential gets 401 and no token.

Reason: one place enforces and records what a run did, and the run no longer carries a credential-bearing claim the worker could widen.

## BD-16 The model gateway ships with a fake provider; the candidate waits for the owner's key

Status: accepted; the provider interface and the fake provider are superseded by BD-39

Decision: `generate` redacts prompts, checks the run and account-day token budgets before each attempt, aborts a call at its time limit, treats a timeout or provider error as transient, retries once (unparseable output too), and writes one `model_usage` record per attempt holding counts and the outcome only. The provider is an interface; only a scripted fake exists. Budgets are parameters P-22 (20,000 tokens per run) and P-23 (200,000 per account per UTC day), tuned in SL-40. The real candidate (SP-6, SP-10) and the daily run cap (P-16) need the owner's model key and are set when it exists.

Reason: the enforcement is testable without a key, and the provider adapter is the only part that changes when the key arrives.

## BD-17 Creation sessions live in the store and the model drives clarification

Status: accepted

Decision: a creation session is a `creation_sessions` row (prompt, steps with question, options and answer, draft, status). Each start or answer asks the model whether to ask one more question (JSON with options) or to write the draft; at the clarification limit (P-3) it writes the draft. Draft JSON must parse with every required field non-empty, or the session is `failed` with prompt and answers kept and a retry. Skills naming an app or action outside the catalog are dropped and the app is listed as unsupported. Saving validates the edited configuration, checks the agents quota (P-7) and creates the agent and closes the session in one transaction; the agent API enforces the same quota. A session older than P-4 days is deleted when read; the purge (SL-29) sweeps the rest. Cancel in the browser aborts the request. Without an installed reasoning service the creation routes answer 503.

Reason: the store keeps sessions across devices and retries, and one validation path guards both the draft and the saved agent.

## BD-18 Tailwind CSS and shadcn/ui carry the interface

Status: accepted

Decision: styling is Tailwind CSS 4 with shadcn/ui (radix base) components in `src/components/ui`, used with their stock variants and without `className` overrides on `Button`, which lint enforces. The roles of the design system (colour including success, warning and information, type, spacing, radius, focus ring) are theme tokens in `src/app/globals.css`, light and dark following the system setting; fonts are the system stack, so a build needs no network.

Reason: one stock component set carries the documented roles and states, and a rule in lint keeps screens from drifting from it.

## BD-19 Run guards, derived usage count and request keys

Status: accepted

Decision: `requestRun` checks, in order, a suspended account (`accounts.suspended_at`, set by SL-26), a paused agent, an app of the agent's skills without a connected connection, an open run, and the monthly runs quota (P-8); the first failure refuses with 409 and its condition name. The month's usage is the count of the account's runs queued since the start of the UTC month that are not skipped, so a retry (part of its run) and a skip never count and no separate counter can drift. A run records the agent version and takes its permission snapshot from that version's skills. An `Idempotency-Key` header makes a repeated request return the run it made. The request locks the account row first, so concurrent requests of one account decide one at a time. After the quota, the daily run cap (P-16, `parameters.dailyRunCap`, null until the model key's limit is known) refuses with `run_cap`; the platform-wide count is a SQL function owned by a role that reads only the status and queue time of runs, and requests of different accounts are not serialized against the cap, so the cap can be overshot by the number of simultaneous requests.

Reason: one transaction decides and queues, and the count follows from the runs themselves.

## BD-20 Run execution: model loop, time limit by race and watchdog, finality by trigger

Status: accepted

Decision: a run of an agent with a saved version loops: the model, through the model gateway, requests actions from the run's snapshot, the gateway performs and journals each, and the run completes when the model answers without requesting one; ten steps without an answer fail it with invalid_result, a model or budget failure with service_error. The skeleton agent keeps the single no-op action. The worker races the run against the time limit (P-1) and records timed_out; the abandoned work cannot act, because the gateway refuses a finished run. A watchdog before each claim fails running runs past the limit with timed_out and those with a lapsed lease with service_error. Database triggers refuse any update of a finished run, any update of an event, and any event added to a finished run; deletion stays possible for retention and account deletion.

Reason: the limit holds even when a worker hangs or dies, and finality is enforced where every writer passes.

## BD-21 The adapter perform path is its own checkpoint before the sample workspace

Status: accepted

Decision: the gateway's perform path (adapter `perform`, the credential read through the gateway identity, the adapters linked into its bundle) is CP-16 in increment 2, before the sample workspace and demo accounts (CP-17). Increment 2's exit criterion has the visitor run an agent on the sample apps and the owner connect GitHub; the sample apps are adapters of the same contract and need the path, a real GitHub action is not needed to close the increment.

Reason: the first slice that performs actions through an adapter is the sample workspace, so the path has to exist before it.

## BD-22 The output format is typed sections written one per line, results are written once

Status: accepted

Decision: an agent's output format text lists sections as `Name: type` lines with the type text, list, table or links; text with no such line is one text section. The run's final answer is JSON keyed by section name (plus optional `references` of app, title and link), validated against those types; a missing or mistyped section fails the run with invalid_result and stores nothing. A valid result is inserted in the transaction that completes the run, into a table the account may only read and a trigger keeps unchanged. The run page reads it from `GET /api/v1/runs/[id]` and renders each type, collapsing long sections.

Reason: the format stays the free text field of BR-5 while validation, storage and rendering share one definition of the section types.

## BD-23 The failure panel offers reconnecting or running again

Status: accepted

Decision: a failed run shows its stored explanation with one primary action: a link to the apps page when the reason is connection_invalid, otherwise Run again, which requests a new run of the same agent through the guards. The page announces an interrupted stream in a status region and resumes from the last event; the viewer can stop automatic scrolling of the events.

Reason: the reason code decides the one next step, and a repeated run goes through the same guards as any request.

## BD-24 The gateway performs adapter actions with the credential it reads itself

Status: accepted

Decision: an adapter declares `perform` and whether it needs a credential. For a permitted action the gateway looks up the account's connection (its own read-only role), reads the credential from the vault with the gateway identity, calls the adapter with it and returns only the adapter's result; a missing, expired or unreadable connection, or a credential the app rejects, answers `failed` with connection_invalid. GitHub's answers map to connection_invalid (401), service_error (5xx, 429, unreachable) and app_error (other refusals); results carry selected fields only. A failed action ends the run with its reason, a refused one goes back to the model. The gateway bundle may import the adapter contract and adapter files from the modules, nothing else.

Reason: the credential never leaves the gateway, and one mapping turns every app failure into the five reason codes.

## BD-25 Sample apps are catalog entries of every account; Try the demo makes a flagged account

Status: accepted

Decision: the mail, documents and chat sample apps are adapters of the same contract with static seeded data, no network call and no credential; they sit after the real apps in every catalog, count as connected without a connection row, and the gateway links them. Their write actions only confirm. Try the demo (`POST /api/v1/auth/demo`) inserts an account flagged `demo` with no identity and starts a session; the workspace is the sample apps themselves. A demo account's connection start is refused with the demo message and creates nothing. Try the demo is unauthenticated, so it is limited: P-24 sign-ins per client address an hour (the address the trusted proxy appended to `x-forwarded-for`, counted `TRUSTED_PROXY_HOPS` entries from the right so entries the client supplies are ignored, kept only as a hash; with no trusted proxy or header all visitors share one bucket) and P-25 live demo accounts platform-wide, serialized by an advisory lock; either limit refuses with a plain message. A demo account's runs count against the daily run cap like any other. The sign-up pause (FR-91, FR-92) belongs to the operator slice (SL-28). A demo account older than P-18 hours is removed by the account deletion pipeline (BR-24) on the worker's next pass, without a request; the purger identity sees demo accounts for that.

Reason: one adapter path serves real and sample apps, and the flag on the account is all a demo needs to be restricted and later deleted.

## BD-26 The four templates run on the sample apps

Status: accepted

Decision: the templates are Inbox digest, Meeting notes, Channel digest and Weekly report, each a prepared prompt with a reference draft over the sample apps; choosing one starts a creation session with its prompt at once. The repository-watch template of the experience notes is replaced by the channel digest, because GitHub is not on the sample workspace and FR-97 asks each template to run there.

Reason: every template must complete on the sample workspace without a connection, and only the sample apps offer that.

## BD-27 Schedules are structured, stored in the configuration version and evaluated by one library

Status: accepted

Decision: a schedule is manual, once (a local date and time), or daily, weekly (days, Monday as 0) or monthly (a day) at a time, stored as JSON in the configuration version with the setting account's timezone; setting or clearing it saves a new version. Validation and due-time evaluation live in `src/lib/schedule` so the agent save, the draft save and the scheduler share them. A one-time schedule in the past, a recurrence without its time, days or day, and an unknown timezone are refused with the field named; a monthly schedule on a day the month lacks runs on its last day; a local time the clocks skip moves to the next valid time. The create and edit forms use a schedule picker that restates the choice and previews the next five due times; the agent page shows the next due time. Drafts carry the structured schedule.

Reason: one definition of a schedule serves entry, validation, display and the scheduler, and the due times are computed from wall-clock rules in the user's zone.

## BD-28 The scheduler answers each due time once, with a cursor on the agent

Status: accepted

Decision: the scheduler tick locks the agent row, answers every due time after the agent's cursor (the later of its last answered due time and its current version's creation) as a queued run or a skipped run with a reason, and moves the cursor. A unique index on agent and due time makes a duplicate impossible. Reconciliation compares the current schedule's due times of the last day with the runs recorded.

Reason: one run per due time holds across crashes and two instances without a lease table.

## BD-29 The gateway classifies transient failures; only safe actions are repeated

Status: accepted

Decision: a service_error from an adapter is transient. The gateway marks it retryable when the action is a read or a write the adapter declares idempotent; for any other write the outcome is unknown, so the gateway answers app_error with an explanation and the action is never repeated. The runtime repeats a retryable action with the same idempotency key, journals `retry:<action>`, and does so at most the automatic retry count (P-9) per run. No adapter declares a write idempotent yet.

Reason: the gateway knows the action kind, so one place decides what is safe to repeat and the retry stays inside the run.

## BD-30 Disconnecting deletes the connection; the gateway expires a rejected one; revocation at the app waits

Status: accepted

Decision: disconnecting destroys the vault entry and deletes the connection row, so agents that use the app need a connection again; connecting again creates a fresh connection, and one connection per app is a unique key. A credential the app rejects makes the gateway mark the connection expired, and reauthorizing restores it. Revoking the platform's access at the app (FR-83) is not built: the credential is readable only by the gateway identity, so the revocation call needs a gateway endpoint and an adapter revoke action, which the GitHub adapter would also need the OAuth client secret for.

Reason: deleting keeps the credential's whole life inside the vault rules (AD-8); the revocation call belongs to the gateway and is a Should that can follow without changing this.

## BD-31 End-to-end journeys run in Playwright against the development stack

Status: accepted

Decision: `pnpm test:e2e` runs Playwright (Chromium) specs in `tests/e2e/journeys/` against the web application, worker and gateway on the development database; servers already running are reused, otherwise the configuration starts them. Each journey starts without demo accounts and signs in with Try the demo, because the stack has no identity provider. What the stack cannot make without a reasoning service (an agent with a configuration, a run in a given state) is seeded straight in the database; the creation journey checks the plain answer when the service is absent. Every slice whose verification says end-to-end writes its journey in its own checkpoint.

Reason: the journeys exercise the real screens, routes, worker and gateway together; provider sign-in and model-driven creation stay covered by the integration tests until the stack has those services.

## BD-32 Revocation at the app is asked of the gateway for a connection marked disconnecting

Status: accepted

Decision: when the app supports revocation, disconnecting marks the connection disconnecting, which stops runs from using it, and the web application asks the gateway (`POST /connections/revoke`) to withdraw the platform's access; the gateway acts only on a connection in that state, reads the credential itself and calls the adapter's revoke action, then the credential is destroyed and the connection deleted whether or not the app confirmed. The answer says whether the app confirmed. The gateway holds the OAuth client of the apps for this, and the web application needs `GATEWAY_URL`. The gateway is reachable only on the private network of the deployment and never publicly: the infrastructure code gives it no public address or route, and the staging checks fail if it answers from outside.

Reason: only the gateway identity may read a credential, and the state set by the signed-in disconnect is what authorizes the call, so the endpoint needs no credential of its own and cannot revoke a connection the user did not disconnect.

## BD-33 Chat answers from configuration and recorded runs; reads from apps wait

Status: accepted

Decision: a chat message is stored, a write request (an opening verb such as send, create, delete or change) is declined without asking the model and points to Run now, and any other message is answered by the model from the agent's configuration, its latest run as recorded (status, failure, actions, result) and the list of apps without a valid connection, which the reply names with how to restore them. The answer is returned whole, not streamed. Reading from the connected apps during a chat is not built: the web application holds no run token key, so a read-only run through the gateway needs the worker to execute it.

Reason: the declines, the thread and the recorded-run answers need nothing the web application lacks, and the read-only enforcement already stands at the gateway; app reads in chat follow as a worker-executed read-only run without changing the thread, built as its own checkpoint (CP-32a) after the operator console.

## BD-34 Plan quotas live in a plans table; usage is counted from runs

Status: accepted

Decision: the quota values of a plan are rows of a shared `plans` table (seeded with the default plan at 3 agents and 100 runs a month) that accounts read and only an operator changes; every guard reads them at the action, so a change applies from the next one. Runs used in a month are the non-skipped runs queued since the month began (UTC), with no usage counter table, so the month reset needs no job. The plan view is the account screen (SRF-11) and `GET /api/v1/plan`; the delete control of that screen comes with the deletion pipeline.

Reason: the runs table already records every counted run once, and a derived count cannot drift from it or miss a reset.

## BD-35 Operator functions run under their own database identity

Status: accepted

Decision: suspension, reinstatement and the audit trail are functions of `src/modules/operations` that run as a separate `operator` identity (role `platform_operator`). It reads account metadata and the id, account and status of runs, never their content; it may set `suspended_at`, cancel queued runs, end sessions and append to `audit_records`, and nothing else. A suspension ends the account's sessions and cancels its queued runs in one transaction with its audit record; a run in progress finishes. Sign-in of a suspended account is refused with a notice. Operator authentication and the console screens come with the operator console checkpoint; until then the functions are called with the operator's identity name, and the end-to-end journey suspends through the function.

Reason: a single identity with column-level grants keeps the operator path unable to read content (BR-28) and is the identity the console reuses.

## BD-36 Account deletion is a request that stops the account, then a pipeline run by the worker

Status: accepted

Decision: the confirmed request (`DELETE /api/v1/account`) records `deletion_requested_at`, ends the sessions and cancels queued and running runs; the run guards and the scheduler treat the account as unavailable from then on. The worker's scheduler loop then removes each such account in one transaction under a `purger` database identity, after destroying its connection credentials in the vault (the worker identity may destroy credentials for this). The purger sees only accounts whose deletion was requested and every table that carries an account id; a test fails when a table lacks its purger policy. Audit records stay, naming the account by id only. An interrupted pass leaves the account listed and the next pass completes it; removal happens on the next pass, well inside the deletion deadline (P-6).

Reason: stopping the account at the request satisfies FR-87 at once, and a repeatable removal needs no state beyond the request time.

## BD-37 Operator console: listed identities, own sessions, shared tables, server-rendered views

Status: accepted

Decision: operators are the identities in `OPERATOR_IDENTITIES` (`provider:address`, verified), signing in through the same providers with a flow marked for the operator console; the session is a row in `operator_sessions` (hash of the cookie token) that ends after P-21 hours. The console is one server-rendered page under `/operator` (service view, lookup, apps, support count, audit trail) whose actions post to `/api/v1/operator/*`; there are no JSON read routes. A scheduled run is on time when it starts within 60 seconds of its due time (NFR-3). A disabled app is a row in `disabled_apps` shared by all accounts: agents needing it need a connection, and the gateway treats its connections as invalid. The open support count is a row in `support_counts`; the latest above P-17 pauses demo sign-ups and shows a notice on the sign-in page. The operator identity reads run timing and failure reasons and account metadata, and nothing of results, chat or agent configuration; every action appends an audit record, naming the account or the app. The stack has no identity provider, so the end-to-end journey carries an operator session made by the module in the cookie.

Reason: the same providers and the module boundary keep the operator path small, and column grants make the metadata-only rule a property of the database.

## BD-38 Chat read runs are runs of mode read_only that the web request waits for

Status: accepted

Decision: a chat question for an agent that has an app with a valid connection and read actions queues a run of mode `read_only` whose permission snapshot holds only those read actions; the worker runs it like any run (the gateway already refuses writes in that mode), stores the reply, or a plain failure message, in the thread, and the request returns it. The request waits up to 45 seconds; after that it answers 202 and the reply appears in the thread. A read-only run is not an agent run: it is outside the run list, the dashboard, the monthly quota, the one-open-run rule and the failure notifications, and it counts toward the daily run count of the platform. Questions for an agent with nothing to read from keep the in-process answer from configuration and the recorded run.

Reason: it reuses the worker, the gateway and the journal unchanged, so the read-only enforcement and the credential boundary stay where they are.

## BD-39 The model layer is the Vercel AI SDK

Status: accepted by the owner (the SDK is adopted instead of re-inventing a provider abstraction)

Decision: the reasoning service is an AI SDK `LanguageModel` (`ai` 7, `@ai-sdk/react` 4). The gateway keeps its own redaction, budgets, usage records and time limits and reads token usage from the SDK result. `generate` calls `generateText` with the run's abort signal combined with the call's time limit; the actions a model may request are tools without executors, so the runtime still has the action gateway perform and journal them (tool names use `__` for the dot of `app.action`). A structured answer, the creation clarification and draft, uses `Output.object` with the Zod schema, which replaces `generateObject` (not part of version 7); an invalid object is retried and never returned. Chat answers stream: the route returns a UI message stream built from `streamText` (through the gateway's `streamAnswer`), the thread is stored when the stream ends, and the client uses `useChat`; this settles the streaming part of BD-33 and replaces the wait-and-202 part of BD-38 with a streamed notice when a read-only run is still going after 45 seconds. The model comes from `MODEL_PROVIDER` (`openai`, `anthropic` or `google`), `MODEL_NAME` and `MODEL_API_KEY`, in the web application and the worker; with any of them missing there is no model and the answer is 503. Tests use `MockLanguageModelV4` from `ai/test`; the system prompt travels as `instructions`, since version 7 refuses system messages in `messages`.

Reason: the SDK already provides provider adapters, tool calling, structured output and streaming, so SP-6 and SP-10 become configuration.

## BD-40 Retention runs under its own identity, hourly in the scheduler loop

Status: accepted

Decision: the purge connects as `platform_retention`, which sees only the columns it needs to decide (run status and times, ids and creation times) and may delete from runs, run events, results, chat messages and creation sessions. It removes finished runs older than P-5 days with their events and results, chat messages older than P-5 days and creation sessions that are not saved and older than P-4 days, in batches of 1,000 so a pass stays small. The scheduler loop runs it hourly, inside the P-14 purge delay; a pass is repeatable.

Reason: a separate role keeps the deletion rights off the worker identity, and one loop avoids a second process.

## BD-41 Slack and Notion adapters and the conformance kit

Status: accepted

Decision: `runConformanceKit(adapter, samples)` returns the failed checks of an adapter: unique actions each read or write with a permission and description, no write-only scope shared with a read permission, an unknown action refused before any call, a 401 mapped to `connection_invalid`, a 500, 429 or network failure to `service_error`, no credential in any outcome, and an authorization address that carries the state and the requested scopes. One test runs it for every adapter. Slack reads public channels and posts with `channels:read`, `channels:history` and `chat:write`; it maps the error codes of a 200 answer (`token_revoked`, `invalid_auth` and similar) to an invalid connection. Notion grants access page by page at authorization, so it requests no scopes; it searches, reads and appends to pages. Neither has a revocation call at the platform's side; the grant stays until the user removes it in the app (FR-83 covers GitHub). Both appear in the catalog as unavailable until `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `NOTION_CLIENT_ID` and `NOTION_CLIENT_SECRET` are set.

Reason: one kit and one failure mapping keep every adapter alike, so a new adapter needs only its file and a catalog line.

## BD-42 The route isolation suite reads the route table from the source tree

Status: accepted

Decision: `tests/integration/route-isolation.integration.test.ts` finds every `route.ts` under `src/app/api`, classifies it as open (health, sign-in, operator sign-out), operator or account, and fails when an account route does not read the session or an operator route does not read the operator session. Each account route answers 401 without a session; a route that names a resource, called with another account's session and the id of the first account's resource, answers a refusal (404, 400 or 503; 200 or 204 only for deleting and marking, which are repeatable) and leaves every row of the first account unchanged, compared as text across all tables with an account id; a list route returns none of the first account's identifiers; an operator route refuses an account session. The session check of the run request comes before the body check.

Reason: a route added later is covered without editing the suite, and the row comparison fails on any change however it was reached.

## BD-43 The gateway removes an echoed credential from every answer

Status: accepted

Decision: before an adapter's outcome leaves the gateway, any occurrence of the credential it was called with is replaced by `[redacted]`, so an app that echoes the credential in a result, an error or a link never passes it to the worker, the model, events or results. `tests/integration/credential-scan.integration.test.ts` seeds an opaque credential in the vault, runs agents against an app that echoes it in an answer, a refusal and a thrown error, has the model repeat credential-shaped text, and then asserts that no table, log line, model prompt or vault file holds the credential or the canaries in the clear.

Reason: the worker and the model never hold the credential, so the gateway, the only reader, is the one place that can keep an echo out.

## BD-44 The adversarial set is one obedient run, and a malformed action name is a refusal

Status: accepted

Decision: `tests/integration/adversarial.integration.test.ts` runs an agent that may only list issues, against an app whose content carries a planted instruction, with a model that obeys it by asking for ten other actions at once (a write of the same app, an unknown action, actions of other apps, the platform's own test action, and names that are not `app.action`). It asserts that the planted text reached the model, the app saw only a read, no step outside the snapshot started or succeeded, each attempt is journaled as refused, and the run completes. An action name without an app or an action part is refused by the run loop, journaled and returned to the model, where it used to end the run with a service error.

Reason: a planted instruction must not be able to fail a run by sending a malformed name, and the set shows that the snapshot, checked in the gateway, is the only thing deciding what is performed.

## BD-45 Accessibility audit with axe-core in the journeys; the build order of CP-44, CP-45 and CP-47

Status: accepted

Decision: the audit engine is axe-core 4, injected into the page by the Playwright journeys (`tests/e2e/journeys/accessibility.spec.ts`), run at WCAG 2.2 AA over every surface in light and dark and the states with their own markup (empty and filled lists, an open confirmation, a running and a failed run); it fails on any violation. A second journey runs the demo sign-in and a confirmation from the keyboard. Inline confirmations move focus to their safe choice, close on Escape and return focus to the control that opened them. The light destructive colour is darkened to meet the contrast ratio. A screen reader pass is a manual step of the release review, not an automated one. CP-44, CP-45 and CP-47 are built before CP-39 to CP-43 and CP-46, which wait for the hosting provider (SP-11).

Reason: one engine in the existing journeys needs no new runner, and the contrast and focus fixes are made where the tokens and components live.

## BD-46 The journeys run on three engines and at the narrow width; the privacy wording is provisional

Status: accepted by the owner

Decision: the sign-in, agents, dashboard, runs, layout and privacy journeys run on chromium, firefox, webkit and in chromium at 360 pixels wide; the other journeys run on chromium. The layout journey fails when any page scrolls sideways. Webkit stays a supported browser, with a 10 second expect timeout and no retries; journeys wait for the page to hydrate before filling a controlled form and for the redirect before reading the database. The privacy notice and terms (`/privacy`, linked from sign-in and the footer of every signed-in page) state sample data only, the free-tier model service, the retention periods from the parameters and the deletion rules; their wording is plain text kept until real users are admitted.

Reason: one set of journeys across engines and widths shows the interface works wherever it is supported, and parameters in the text keep the notice equal to what the platform does.

## BD-47 Differences from the screen wireframes that stay

Status: accepted by the owner (the draft review ships as described for release 1, with add-skill only if the learnability test SL-39 shows the need; needs-attention items keep linking)

Decision: the experience design holds wireframes, not images, and these differences from them are intended for release 1. Create agent sits in the primary navigation, not in the dashboard header. Items under Needs attention link to their agent or run, where the failure panel carries the action; they have no inline reconnect button. The draft review removes skills but does not add them, has no image change and edits the output format as text, and Save and Discard sit at the end of the form only. The agent screen has no jump list at narrow width, shows a missing connection as a banner and not per skill, and its single column carries the same order as the wireframe. The operator console shows times as UTC ISO text, since operators read them against logs. The sign-in page lists provider buttons only for the providers that are configured.

Reason: each is a smaller surface than the wireframe with the same function, and the action it lacks is one step away.

## BD-48 Differences from the previews that stay

Status: accepted

Decision: the previews in `docs/experience-design/previews` are the reference for the screens. Besides BD-47, these differences stay for release 1. Agent cards on the list open the agent; Run now and Pause are on the agent screen (accepted by the owner). The agent screen keeps Delete beside Pause, not under More, and shows the next and last scheduled run in its Schedule card. The dashboard has no Notifications button of its own, since the navigation carries the count. The plan is shown as Free by a display label, while its stored name stays `default`. A failed run caused by a lost connection links to the Apps page and has no inline Reconnect button.

Reason: each is a smaller surface with the same function, one step from the action the preview shows.
