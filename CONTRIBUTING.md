# Contributing

## Workflow

1. Branch from an up-to-date `main`, one branch per increment, named `inc-<n>`.
2. Keep each commit small and focused: one concern per commit, with its tests and documentation.
3. Open a pull request using the template. CI must pass.
4. Merge with **rebase**, so `main` stays linear and every commit of the increment stays, each passing the checks on its own. After the merge, tag the increment on `main` (`inc-<n>`).

## Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint locally and in CI.

```text
<type>(<optional scope>): <imperative summary, lower case, no period>

<one to three short lines of reason, when not obvious>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Explain the reason in the body when it is not obvious. The pull request title names the increment.

## Before pushing

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
```

The git hooks are part of the workflow. Do not bypass them with `--no-verify`. Before a commit, the hook lints and formats the staged files, typechecks the project and runs the unit and component tests that import a staged file.

## Code conventions

- TypeScript is strict. `any` is an error and unused variables are errors unless prefixed with `_`.
- Import with the `@/` alias for anything under `src/`. Import order is enforced by Prettier.
- No `console.log`. `console.warn` and `console.error` are allowed.
- Tests sit next to the code as `*.test.ts(x)`.

## Commands

Root scripts.

| Command              | Does                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm dev`           | Runs the web application, the worker and the gateway locally with a local database               |
| `pnpm typecheck`     | Type checks every unit                                                                           |
| `pnpm lint`          | Lint rules and import boundaries                                                                 |
| `pnpm format`        | Formats the repository                                                                           |
| `pnpm test`          | Unit and cross-module tests                                                                      |
| `pnpm test:e2e`      | Browser journeys and the accessibility audit (chromium; the matrix in CI)                        |
| `pnpm eval:drafts`   | Scores drafts of the 50 reference prompts (scripted mock model)                                  |
| `pnpm eval:briefing` | Traces the briefing of 20 fixed run histories to run records                                     |
| `pnpm eval:cost`     | Prices the metered usage of 6 fixed agents' runs (scripted mock model); exit 1 above the ceiling |
| `pnpm test:provider` | One real model call with the configured key; PASS with latency or the provider error             |
| `pnpm test:suites`   | Isolation, credential, adversarial and connector suites                                          |
| `pnpm db:generate`   | Generates a migration from table changes                                                         |
| `pnpm db:migrate`    | Applies migrations, including the hand-written ones                                              |
| `pnpm build`         | Builds the web application and bundles the worker and the gateway                                |
| `pnpm check`         | typecheck, lint, test and build in that order                                                    |
| `pnpm scan:secrets`  | Fails on a credential pattern in source or configuration                                         |

Reports that a script writes under `docs/evidence/` (`load-and-burst.md`, `recovery-drills.md`) are never hand-edited; interpretation goes in a sibling `-analysis.md` file that no script writes.

## Naming and IDs

- Files in kebab-case. Tests next to the code as `*.test.ts`. Browser tests under `tests/`.
- A test name starts with the requirement, rule or quality target it verifies: `refuses a run for a paused agent`.
- Commit messages are Conventional Commits, `type(scope): summary`, with an optional body of one to three short lines: `feat(runs): execute runs with a model loop`. One branch and one pull request per increment, named `inc-1` to `inc-7`. The pull request is rebase-merged, so every commit stays on the main line and passes the checks on its own. The tag of the same name goes on the main line after the merge.
- Tests that need the database are named `*.integration.test.ts` and run with `pnpm test:integration`.
- Terms in code follow the glossary: agent, run, skill, connection, result, schedule, quota, draft.

## Pipeline stages

Install, typecheck, lint, test, integration test, build, secret scan, apply migrations to staging, deploy, end-to-end and accessibility tests, release suites, credential scan of the logs. The stages are provider-neutral; the service that runs them is not fixed yet.

## Interface and model code

- Screens use Tailwind CSS and the stock shadcn/ui components in `src/components/ui`; the colour, type, spacing and radius roles are theme tokens in `src/app/globals.css`, and lint refuses `className` overrides on `Button`.
- Model calls go through the model gateway over Vercel AI SDK language models; tests script the model with `ai/test` mocks through `tests/support/model.ts`.
