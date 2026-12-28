# Architecture

How the platform is built, for people who change it.

## Shape

A modular monolith for the user-facing parts, a separate run worker and a separate action gateway.

- The web application is one Next.js package with a long-running Node server. Pages and route handlers sit in `src/app`; business rules sit in domain modules under `src/modules`. Modules own their data and call each other through in-process interfaces.
- The run worker (`src/worker`) schedules runs and executes them from a PostgreSQL-backed queue (pg-boss). A job carries only a run id.
- The action gateway (`src/gateway`) is the only component that holds app credentials. Agents act only through it, within the permissions saved with the agent, using run tokens.
- The model gateway (`src/modules/model-gateway`) is the only path to the reasoning service. It enforces budgets, redacts and meters usage.
- PostgreSQL is the store. Every tenant row carries an account id and is protected by row policies, so the database decides what an account can see.
- Credentials live in a secret store behind an interface. The development backend keeps encrypted files in a local directory that is never committed; a hosted backend is selected with `SECRETS_BACKEND`.

## Runtime

- A run is created together with its job in one transaction. The worker claims the job, runs the agent's steps, validates the result against the output format and moves the run to a final state. A finished run never changes.
- The scheduler decides when a scheduled run is due and answers each due time with a run or a recorded skip; a daily reconcile repairs gaps. Schedules follow the account's time zone, including daylight changes.
- A transient failure is retried only for actions that are safe to repeat. A job gets a heartbeat, one retry and then a dead-letter queue.
- Live run updates reach the browser as a stream; the browser resumes after the last event it saw.
- Cancelling, pausing an agent, disconnecting an app, suspending or deleting an account all stop the runs they affect.

## Codemap

- `src/app`: pages and route handlers under `api/v1`. The signed-in area is `(app)`, the public user guide is `guide` (its pages are in `content/guide`), sign-in and legal pages are `(public)`, the operator console is `operator`. A new screen or endpoint starts here and calls a module; no SQL and no business rule lives here.
- `src/proxy.ts`: runs before every `/api` route and refuses cross-site state-changing requests.
- `src/server`: what route handlers share: request context, session cookies, error answers, the sign-in rate limit and the live streams.
- `src/components`: screen components over the stock shadcn/ui set in `components/ui`.
- `src/modules/account`: sign-in, sessions, demo accounts, time zone, plans, suspension and the account deletion pipeline.
- `src/modules/agents`, `creation`, `chat`: agents and their versions, guided creation, and chat with an agent's read-only runs.
- `src/modules/runs`: guards, run requests, the scheduler tick, claiming and failing a job's run, results and retention.
- `src/modules/runtime`: one run's step loop. `model-gateway`: see above. `demo-model`: the scripted model of demo accounts.
- `src/modules/adapters`, `connections`: app adapters and the connection lifecycle. `dashboard`: read models and notifications. `operations`: the operator console.
- `src/lib/data-access`: the only code that talks to the store: tables, repositories, account and system scopes. A new table needs a table file, a migration in `drizzle/migrations` with its grants and policies, and a repository.
- `src/lib/jobs`: the run queue. `config`: environment and parameters. `contracts`: shared shapes and the error model. `schedule`, `secrets` and `telemetry`: scheduling maths, the secret store and structured logs and metrics. `code-tour`: cuts the excerpts of the guide's code tour from the source by text anchors; its steps are in `src/components/code-tour`. `tour`: the guided tour over marked elements on driver.js; its steps and screens are in `src/components/tour`.
- `scripts/migrate.ts`: applies migrations and installs the queue's schema. `ops`: environment definitions and pipeline gates. `tests`: integration tests, support code and browser journeys.

## Rules between folders

- `src/lib` imports nothing above it. `src/modules` imports only `src/lib` and other modules. Neither imports `src/app`, `src/server`, components or the entry points.
- The worker and the gateway hold no web code, and the gateway never imports the worker. Web code never imports the worker or the gateway. Lint enforces these.
- Every store access runs in an account scope or a system identity; row policies, not callers, decide what a scope sees.
- Credentials are read only in the gateway.

## Technology

TypeScript on Next.js; Tailwind CSS with shadcn/ui; PostgreSQL with Drizzle; pg-boss for the queue; the Vercel AI SDK behind the model gateway; Vitest for unit and integration tests; Playwright with axe-core for browser journeys and accessibility audits; pnpm and Docker for local work.
