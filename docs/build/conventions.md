## Commands

Root scripts.

| Command             | Does                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`          | Runs the web application, the worker and the gateway locally with a local database |
| `pnpm typecheck`    | Type checks every unit                                                             |
| `pnpm lint`         | Lint rules and import boundaries                                                   |
| `pnpm format`       | Formats the repository                                                             |
| `pnpm test`         | Unit and cross-module tests                                                        |
| `pnpm test:e2e`     | Browser journeys and the accessibility audit                                       |
| `pnpm test:suites`  | Isolation, credential, adversarial and connector suites                            |
| `pnpm db:generate`  | Generates a migration from table changes                                           |
| `pnpm db:migrate`   | Applies migrations, including the hand-written ones                                |
| `pnpm build`        | Builds the web application and bundles the worker and the gateway                  |
| `pnpm check`        | typecheck, lint, test and build in that order                                      |
| `pnpm scan:secrets` | Fails on a credential pattern in source or configuration                           |

## Naming and IDs

- Files in kebab-case. Tests next to the code as `*.test.ts`. Browser tests under `tests/`.
- A test name starts with the requirement, rule or quality target it verifies: `FR-41: refuses a run for a paused agent`.
- Commit messages are Conventional Commits, `type(scope): summary`, with the slice ID on the first body line (`SL-12`) and a body of one to three short lines: `feat(runs): execute runs with leases`. One branch and one pull request per increment, named `inc-1` to `inc-7`. The pull request is rebase-merged, so every commit stays on the main line and passes the checks on its own. The tag of the same name goes on the main line after the merge.
- Tests that need the database are named `*.integration.test.ts` and run with `pnpm test:integration`.
- Terms in code follow the glossary: agent, run, skill, connection, result, schedule, quota, draft.

## Pipeline stages

Install, typecheck, lint, test, integration test, build, secret scan, apply migrations to staging, deploy, end-to-end and accessibility tests, release suites, credential scan of the logs. The stages are provider-neutral; the service that runs them is chosen in SL-2.

## Interface and model code

- Screens use Tailwind CSS and the stock shadcn/ui components in `src/components/ui`; the colour, type, spacing and radius roles are theme tokens in `src/app/globals.css`, and lint refuses `className` overrides on `Button`.
- Model calls go through the model gateway over Vercel AI SDK language models; tests script the model with `ai/test` mocks through `tests/support/model.ts`.

Reviewed against: 7c46060
