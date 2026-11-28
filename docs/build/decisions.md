## BD-1 Skeleton adapter lives in the gateway

Context: the walking skeleton calls a fake adapter through the action gateway (SL-1), locally and in staging. The adapters unit (MOD-10) is created later (SL-6), and the test support folder is not part of any deployable.

Options: (1) the gateway imports the test fake from `tests/support`; (2) a minimal adapter file in the gateway, re-exported by the test support; (3) create MOD-10 early.

Decision: option 2. The adapter is `src/gateway/fake-adapter.ts`; `tests/support/fake-adapter.ts` re-exports it. SL-6 moves it into MOD-10 as the connector test kit's reference adapter.

Reason: the deployed gateway imports nothing from tests, and no later unit is created early.

Reverse: move the file into MOD-10 and point both imports at it.

## BD-2 One configuration layer with an environment factory per application

Context: three applications (web, worker, gateway) read different variables.

Decision: `src/lib/config` holds one validation schema per application, built with Zod through the environment package, and `loadConfig(app)` returns the validated environment with the behavioral parameters. No other file reads `process.env`.

Reason: one place to see and test every variable; a missing or malformed value stops the boot of that application only.

## BD-3 Test projects by file name

Context: tests of three kinds run with different environments.

Decision: three Vitest projects: `unit` (`*.test.ts`, Node), `component` (`*.test.tsx`, a DOM environment, shared setup file) and `integration` (`*.integration.test.ts`, Node, needs the test database). `pnpm test` runs unit and component; `pnpm test:integration` runs integration.

Reason: the default test command needs no database, and a test's kind is visible from its name.

## BD-4 PostgreSQL driver and bundling of the two services

Context: SL-1 chooses the driver and the build step that produces the worker and gateway deployables (AD-17).

Decision: `pg` with `drizzle-orm`; migrations are applied by `pnpm db:migrate` (`scripts/migrate.ts`) from the `drizzle/migrations` journal, hand-written migrations included. `esbuild` bundles `src/worker/main.ts` and `src/gateway/main.ts` with their dependencies into `dist/worker/main.mjs` and `dist/gateway/main.mjs`; a test lists the gateway bundle's inputs and fails on any web code, framework or module.

Reason: the most widely used driver, supported by the ORM; a bundle that lists its inputs makes the gateway boundary checkable.

## BD-5 One fixed account stands in for the session

Context: sign-in arrives with SL-5, but the skeleton run needs an account and an agent.

Decision: `src/server/context.ts` acts for one fixed account that owns one fixed agent, created on first use. SL-5 replaces it with the session's account context.

Reason: the request path already takes its account from a context, never from client input.

## BD-6 Listening ports

Context: the worker serves a health endpoint and the gateway serves actions; the three applications run side by side locally.

Decision: `PORT` in the worker and gateway environments, defaulting to 4001 and 4002; the web application keeps the Next.js port.

Reason: no collision between the local processes, and a platform can set the port.

## BD-7 Account and system contexts switch role inside a transaction

Context: row policies (AD-2) must apply on a pooled connection that logs in as the migration owner.

Decision: `withAccount(db, accountId, fn)` and `withSystem(db, identity, fn)` open a transaction, `set local role` to `platform_account` or the identity's role, and for an account set `app.account_id` for that transaction. Repositories take the context they are given and nothing else. The policies, roles and grants are the hand-written migration `0002_row_policies.sql`, kept in the drizzle journal so `pnpm db:migrate` applies them. Runs and run events reach their agent and run through composite keys that include the account id, so a foreign key cannot cross accounts.

Reason: the role switch ends with the transaction, so a pooled connection never keeps a context; the store refuses what the repository would let through.

## BD-8 Logs by the platform logger, metrics through OpenTelemetry

Context: SL-4 chooses the observability library; logs must carry correlation ids and no content or credentials.

Decision: logs are JSON lines written by `createLogger`, which adds the correlation ids of the request or run in progress and passes every field through `redact` before writing; the log platform collects standard output. Metrics use `@opentelemetry/api` and `@opentelemetry/sdk-metrics`, exported over OTLP when `TELEMETRY_ENDPOINT` is set and doing nothing when it is not. The reason code of a failed run maps to one plain-language explanation in `src/lib/contracts/errors.ts`, stored with the run.

Reason: a vendor-neutral standard for metrics keeps the provider open (AD-15), and one redaction point sits on the only path to a log line.
