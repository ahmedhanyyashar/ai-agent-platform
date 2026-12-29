# Decisions

The choices that shape the product, with the reason for each. Structure and module layout are in [architecture](architecture.md).

## Structure

- **A modular monolith with a separate worker and a separate action gateway.** Few moving parts for a small team, in-process calls between modules, and a hard process boundary only where it matters: credentials. A module can be split off later if it needs its own scaling.
- **One package, three entry points.** The web application, the worker and the gateway share one repository. Modules are folders under `src/modules`; each exposes one public interface and others import only through it. Shared code lives in `src/lib`.
- **One folder of shared validation definitions** serves the interface, the forms and the output-format sections, so the rules are written once.
- **SQL-first data access in one folder.** The query builder supports skip-locked claims and row-level security; partitions are plain SQL migrations.
- **The web application runs as a long-running server**, because runs stream live updates. A reverse proxy in front must not buffer or cut the streams.

## Data and tenancy

- **Shared tables with an account id, enforced twice.** The repository layer scopes every call by account, and the database enforces row-level policies keyed to the account of the current transaction. Account and system contexts switch database role inside a transaction. A route isolation test reads the route table from the source tree and fails when an account route does not read the session.
- **PostgreSQL is the primary store.** Run creation, quota counting, claims and uniqueness rules need multi-row transactions.
- **Runs, events and messages live in append-only, time-partitioned tables**, so retention removes whole partitions cheaply.
- **Agent versions are an append-only table.** Each saved configuration is an immutable row; an account may add versions, never change or delete them.
- **Backups age out before the deletion deadline**, and connection keys are destroyed on deletion.
- **Account deletion is a request that stops the account first** (sessions end, runs are cancelled), then a pipeline run by the worker removes the data. Retention and operator functions run under their own database identities that see only the columns they need.

## Runs and scheduling

- **A job queue library runs the runs.** One job per run with a heartbeat, one retry with backoff and a dead-letter queue. A job carries only the run id; the worker reads the run under the account's scope.
- **The scheduler stays the product's own.** It answers each due time once, using a cursor on the agent and a unique index on agent and due time, so several instances never start a run twice. Schedules are structured values stored with the configuration version.
- **Run guards come first.** A run is refused with a named condition for a suspended account, a paused agent, a missing connection, an open run or an exhausted monthly quota. Usage is counted from runs.
- **A run is a model loop.** The model requests actions from the run's permission snapshot, the gateway performs and journals each, and the run completes when the model answers without requesting one. Ten steps without an answer fail the run. The time limit is a race with a watchdog behind it.
- **Output is typed sections**, one per line (text, list, table or links), validated before the result is written. Results are written once.
- **Live updates use server-sent events** with the event sequence as cursor, plus a read-after-cursor endpoint for clients that cannot stream.
- **Chat read questions are runs in read-only mode** that the web request waits for. A write request in chat is declined without asking the model.

## Credentials and permissions

- **The agent runtime holds no credentials; the gateway does.** This gives the smallest exposure, one place to enforce permissions and journal calls, and new apps without touching the runtime.
- **Permission snapshot and run token.** A run carries the permissions saved with the agent. The gateway alone issues and verifies run tokens, and only for a run that is running.
- **Credentials sit in a secret store with envelope encryption.** Each credential is sealed under its own data key, wrapped by a key encryption key. Secret store identities are narrow: the gateway reads, the connections module stores and destroys.
- **The gateway removes an echoed credential from every answer**, so an app that echoes it never passes it on to the worker, the model, events or results.
- **Retry only what is safe to repeat.** Reads and writes that an adapter declares idempotent are retried on a transient failure; any other write whose outcome is unknown is reported, never repeated.
- **Disconnecting deletes the connection** and destroys the secret store entry. For apps that support it, the gateway also withdraws the platform's access at the app.
- **Sessions are server-side and revocable**, with idle and absolute expiry and cookies protected against script access and cross-site use. The product keeps its own sessions because the libraries considered stored tokens in plain text and had no absolute cap. Sign-in uses OpenID Connect with a proof key.
- **Operators are listed identities** with their own sessions and database role; they read account metadata and run status, never run content.

## Model and apps

- **One model gateway for every model call.** It meters per run and account, applies budgets, redacts known secrets, treats timeouts as transient and hides the provider. The model layer is the Vercel AI SDK.
- **Demo accounts are answered by a script** that stands in for the model. A free provider's limits and outages would otherwise fail the first thing a visitor tries.
- **The local demo run has a one-click operator sign-in.** It needs `DEMO_OPERATOR=1`, a development server and a localhost address, so a deployment keeps operators on listed identities.
- **Target capabilities, not a provider.** Hosting needs a relational store with failover and point-in-time restore, secret and key management, autoscaled compute, encrypted backups and static delivery; the provider is chosen against those.
- **The first real adapter is GitHub over OAuth**, then Slack and Notion. A conformance kit checks every adapter against the contract. Sample apps use the same contract with seeded data and no credentials, which is why "Try the demo" works without any connection.

## Interface and testing

- **A resource-oriented interface with a versioned path.** Changes inside a version are additive; creating operations take idempotency keys; paging uses cursors; errors have one shape with a reason code.
- **Tailwind CSS and shadcn/ui carry the interface**, with their stock variants and no overrides on buttons, which lint enforces.
- **Test layers by file name.** Unit (`*.test.ts`), component (`*.test.tsx`) and integration (`*.integration.test.ts`) projects in Vitest; Playwright runs end-to-end journeys against the development stack on three browser engines and at the narrow width. An accessibility audit with axe-core runs in the journeys at WCAG 2.2 AA.
- **One configuration layer.** A validation schema per application; no other file reads the environment.
- **Logs are JSON lines through one logger** that redacts every field; metrics use OpenTelemetry.
