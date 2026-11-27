The planned commits of increment 1 (skeleton and foundations), in the order of the blueprint's planned history, CP-1 to CP-5. Slices in this increment: SL-1, SL-3, SL-4, SL-2. The units are those of [blueprint](blueprint.md); the slices are those of [slices](../planning/slices.md).

Commit messages follow the repository's Conventional Commits rule (`type(scope): summary`, enforced by commitlint). The slice ID is on the first body line, followed by one to three short lines. The increment is one branch (`inc-1`) and one pull request, rebase-merged so each commit stays; the tag `inc-1` goes on the main line after the merge. Paths are relative to the repository root. A file is assigned to the commit whose slice first needs it; the blueprint names the slices that create and extend each unit, not each file, so the split of a unit's files across commits is a derived assignment (see the open points).

## Checks at every commit

Every commit builds on its own. These pass at each commit, in this order, with `pnpm`:

1. `pnpm lint`
2. `pnpm format:check`
3. `pnpm typecheck`
4. `pnpm test`
5. `pnpm build`

The pre-commit hook (lint-staged) and the commit-msg hook (commitlint) run on every commit and are never bypassed. Each commit lists the checks it adds to these.

## Existing scaffold files

The 22 uncommitted entries of the scaffold are assigned as follows.

| Entry                                                                                                                                                                                                                                                                                                                             | Commit |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `.dockerignore`, `.env.example`, `.env.test`, `.gitattributes`, `.gitignore`, `.lintstagedrc.mjs`, `.node-version`, `.prettierignore`, `.prettierrc`, `AGENTS.md`, `CONTRIBUTING.md`, `commitlint.config.mjs`, `eslint.config.mjs`, `next.config.ts`, `next.config.test.ts`, `package.json`, `tsconfig.json`, `vitest.config.mts` | CP-1   |
| `.husky/`                                                                                                                                                                                                                                                                                                                         | CP-1   |
| `.github/` (`dependabot.yml`, `pull_request_template.md`, `workflows/ci.yml`, `actions/setup/action.yml`)                                                                                                                                                                                                                         | CP-1   |
| `src/` (`app/layout.tsx`, `app/page.tsx`, `app/not-found.tsx`, `app/api/route.ts`, `app/api/route.test.ts`, `lib/config/env.ts`, `test/vitest.setup.ts`)                                                                                                                                                                          | CP-1   |
| `docker/` (`compose.yaml`, `compose.test.yaml`)                                                                                                                                                                                                                                                                                   | CP-1   |

## CP-1 scaffold project, config, contracts and pipeline

Message:

```
chore(scaffold): set up project, config, contracts and pipeline

SL-1: scaffold project, config, contracts and pipeline.
```

Units: MOD-1, MOD-2, MOD-21.

Adds:

| Path                                                                       | Unit   |
| -------------------------------------------------------------------------- | ------ |
| `src/lib/config/index.ts`                                                  | MOD-1  |
| `src/lib/config/env.ts`                                                    | MOD-1  |
| `src/lib/config/parameters.ts`                                             | MOD-1  |
| `src/lib/config/*.test.ts` (refuses missing or malformed values)           | MOD-1  |
| `src/lib/contracts/index.ts`                                               | MOD-2  |
| `src/lib/contracts/errors.ts`                                              | MOD-2  |
| `src/lib/contracts/runs.ts`                                                | MOD-2  |
| `src/lib/contracts/events.ts`                                              | MOD-2  |
| `src/lib/contracts/gateway.ts`                                             | MOD-2  |
| `src/lib/contracts/*.test.ts` (valid examples accepted, invalid rejected)  | MOD-2  |
| `ops/pipeline/stages.json` (install, typecheck, lint, format, test, build) | MOD-21 |

Changes to the scaffold, so that every check passes: the CI workflow is `.github/workflows/ci.yml` and the setup action `.github/actions/setup/action.yml`; `package.json` gains `zod`, `@t3-oss/env-nextjs`, `next-themes`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `jest-axe`, `@types/jest-axe`, `jsdom` at their latest majors and a `check` script; `vitest.config.mts` defines the `unit`, `component` and `integration` projects and loads the setup file in the component project; `.prettierrc` loses the tailwind plugin and stylesheet; `docker/` uses PostgreSQL 18; `eslint.config.mjs` gains import-boundary rules (dependency direction of the blueprint); the environment validation lives in `src/lib/config/env.ts`; `.env.example` gains `LOG_LEVEL`.

Checks: the five common checks. The test check includes the config and contract tests. Lint includes the import-boundary rule.

Does not include: any table, process or page (CP-2); the secret scan stage and the environments (CP-5); the contract files for agents, creation, connections, results, chat, dashboard, plan, operator and the model gateway (later slices); the application code that uses the PostgreSQL service (CP-2).

## CP-2 walking skeleton end to end

Message:

```
feat(runs): add no-op run through worker, gateway, store and live stream

SL-1: no-op run through worker, gateway, store and live stream.
```

Units: MOD-3, MOD-4, MOD-5, MOD-13, MOD-14, MOD-18, MOD-19, MOD-20.

Adds:

| Path                                                                                                                                  | Unit   |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `src/lib/telemetry/logger.ts`                                                                                                         | MOD-3  |
| `drizzle.config.ts`                                                                                                                   | MOD-4  |
| `drizzle/migrations/0000_init.sql` (tables `accounts`, `agents`, `runs`, `run_events`, the one non-terminal run per agent constraint) | MOD-4  |
| `src/lib/data-access/index.ts`, `client.ts`                                                                                           | MOD-4  |
| `src/lib/data-access/tables/*.ts` (accounts, agents, runs, run events)                                                                | MOD-4  |
| `src/lib/data-access/repositories/*.ts` (runs, run events)                                                                            | MOD-4  |
| `src/lib/data-access/claims.ts` (`claimQueuedRun`, `extendLease`)                                                                     | MOD-4  |
| `tests/support/db.ts`, `fake-adapter.ts` (re-exports the gateway's), `clock.ts`, `canaries.ts`                                        | MOD-5  |
| `src/modules/runs/queue.ts`, `execute.ts`, `lease.ts`, `events.ts`                                                                    | MOD-13 |
| `src/modules/runtime/loop.ts`, `gateway-client.ts`                                                                                    | MOD-14 |
| `src/gateway/main.ts`, `server.ts`, `perform.ts`, `health.ts`, `fake-adapter.ts` (BD-1)                                               | MOD-18 |
| `src/worker/main.ts`, `claim-loop.ts`, `run-executor.ts`, `health.ts`                                                                 | MOD-19 |
| `src/app/(app)/runs/[runId]/page.tsx` (SRF-9, events only)                                                                            | MOD-20 |
| `src/app/api/v1/runs/route.ts` (request), `src/app/api/v1/runs/[id]/stream/route.ts`                                                  | MOD-20 |
| `src/server/errors.ts`, `streams.ts`                                                                                                  | MOD-20 |
| `src/components/EventTimeline.*`, `StatusBadge.*`, `src/hooks/useRunEvents.*`                                                         | MOD-20 |
| `src/worker/run-executor.test.ts` (cross-module test of the whole path)                                                               | MOD-19 |

Changes: `package.json` (scripts `dev` for the three applications, `db:generate`, `db:migrate`; dependencies `drizzle-orm`, `drizzle-kit`, a PostgreSQL driver); `.env.example` and `.env.test` gain `DATABASE_URL`, `GATEWAY_URL`, `WORKER_ID`; `src/lib/config/env.ts` gains the matching entries per application.

Checks: the five common checks; the staging deployment of SL-1's acceptance is demonstrated in CP-5, since the staging environment is created there. Test includes the cross-module test (an integration test against the database of `docker/compose.test.yaml`, run with `pnpm test:integration`): a run created through the web application is claimed by the worker, calls the fake adapter through the gateway, writes events to the store, and the events stream to a subscriber. Build produces the three deployables, and the gateway bundle imports nothing from the web code.

Does not include: account-scoped access and row policies (CP-3); correlation ids, redaction and the observability library (CP-4); the secret vault, environments and staging deployment (CP-5); sign-in, guards, quota, scheduler, watchdog, purge, partitions.

## CP-3 isolation in the data layer

Message:

```
feat(data-access): scope data access by account with row policies

SL-3: account-scoped data access with row policies and generated tests.
```

Units: MOD-4, MOD-5.

Adds:

| Path                                                                                                                                            | Unit  |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `src/lib/data-access/context.ts` (`withAccount`, `withSystem`)                                                                                  | MOD-4 |
| `drizzle/migrations/0001_account_keys.sql`, `0002_row_policies.sql` (account keys; roles, grants and row policies keyed to the account context) | MOD-4 |
| `src/lib/data-access/isolation.test.ts` (first generated two-account tests)                                                                     | MOD-4 |
| `tests/support/two-accounts.ts`                                                                                                                 | MOD-5 |

Changes: `src/lib/data-access/index.ts`, `client.ts`, `repositories/*.ts` and `claims.ts` (every call goes through the account or system context); `tests/support/db.ts` (policies applied in the test database); `src/lib/data-access/tables/*.ts` if the policies need column changes; `src/worker/claim-loop.ts` and `src/modules/runs/*.ts` (use `withSystem` for claims).

Checks: the five common checks. Test includes the two-account tests: a read or write with another account's context is refused by the repository and by the store; removing a policy makes the two-account test fail (checked once by removing the policy locally, not committed). The isolation tests are integration tests against the database of `docker/compose.test.yaml`; `pnpm test:integration` is part of this commit's checks.

Does not include: the isolation suite of release verification (SL-30); per-route generated tests (a route per account appears with the slice that adds the route); partitions and purge (SL-29); sign-in and the session that sets the account context at request time (SL-5).

## CP-4 telemetry baseline

Message:

```
feat(telemetry): add correlation ids, structured logs and metrics

SL-4: correlation ids, structured logs, observability library.
```

Units: MOD-3, MOD-18, MOD-19, MOD-20.

Adds:

| Path                                                                                                                                    | Unit   |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `src/lib/telemetry/correlation.ts`                                                                                                      | MOD-3  |
| `src/lib/telemetry/metrics.ts`                                                                                                          | MOD-3  |
| `src/lib/telemetry/redact.ts`                                                                                                           | MOD-3  |
| `src/lib/telemetry/*.test.ts` (redaction removes seeded credentials and content fields; correlation ids reach every log entry of a run) | MOD-3  |
| `src/server/middleware.ts` (correlation id per request; the session part comes with SL-5)                                               | MOD-20 |

Changes: `src/lib/telemetry/logger.ts` (structured, redacted, correlated); `src/gateway/main.ts`, `server.ts`; `src/worker/main.ts`, `run-executor.ts`; `src/app/api/v1/runs/route.ts` (carry the correlation id); `src/lib/config/env.ts`, `.env.example` (`LOG_LEVEL`, `TELEMETRY_ENDPOINT`); `package.json` (the observability library chosen in this slice).

Checks: the five common checks. Test includes the redaction and correlation tests. A failed run shows its reason code, explanation and event history from the logs and the store (inspected on the local stack); logs hold no content or credentials.

Does not include: the dashboards, alerts and service-level signals of operational readiness (SL-42); audit records; the log scan of the release suites (SL-31).

## CP-5 environments, secrets and pipeline gates

Message:

```
feat(secrets): add vault access, environments and pipeline gates

SL-2: staging environment, vault access, pipeline gates.
```

Units: MOD-6, MOD-21. Tag: `inc-1`.

Adds:

| Path                                                                                                                                      | Unit   |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `src/lib/secrets/index.ts` (`storeCredential`, `readCredential`, `destroyCredential`, `signRunToken`, `verifyRunToken`)                   | MOD-6  |
| `src/lib/secrets/vault.ts`                                                                                                                | MOD-6  |
| `src/lib/secrets/envelope.ts`                                                                                                             | MOD-6  |
| `src/lib/secrets/local.ts`                                                                                                                | MOD-6  |
| `src/lib/secrets/provider.ts` (the provider chosen in SP-11)                                                                              | MOD-6  |
| `src/lib/secrets/*.test.ts` (a stored credential is readable only through the gateway identity; destroying a connection destroys its key) | MOD-6  |
| `ops/environments/development.*`, `ops/environments/staging.*`                                                                            | MOD-21 |
| `ops/pipeline/gates/` (secret scan)                                                                                                       | MOD-21 |
| `ops/infra/` (provider-dependent)                                                                                                         | MOD-21 |

Changes: `ops/pipeline/stages.json` (secret scan, apply migrations to staging, deploy, endpoint scan); `.github/workflows/ci.yml` (the pipeline stages run in CI); `.env.example` and `src/lib/config/env.ts` (`SECRETS_BACKEND`, `KEY_ID`, `RUN_TOKEN_KEY_ID`); `package.json` (the secret-management client of the chosen provider).

Checks: the five common checks, plus the pipeline secret scan, which fails on a secret planted in source and passes on the commit; the endpoint scan, which finds only encrypted connections on public endpoints; one pipeline run that builds, tests and deploys the three applications to staging, showing the no-op run live in the browser (the exit criteria of the increment).

Does not include: credentials for any real app, the connection lifecycle that stores and destroys them (SL-21, SL-27); the gateway's use of run tokens (SL-7); production environment; runbooks and recovery drills (SL-36, SL-42).

## Choices left to the slices

The PostgreSQL driver (CP-2), the observability library (CP-4) and the secrets provider and hosting (SP-11, CP-5) are decided inside their slices and recorded in [decisions](decisions.md) when made.
