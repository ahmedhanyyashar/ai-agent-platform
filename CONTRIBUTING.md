# Contributing

## Workflow

1. Branch from an up-to-date `main`, one branch per increment, named `inc-<n>`.
2. Keep each commit small and focused: one slice or one concern per commit, with its tests and documentation.
3. Open a pull request using the template. CI must pass.
4. Merge with **rebase**, so `main` stays linear and every commit of the increment stays, each passing the checks on its own. After the merge, tag the increment on `main` (`inc-<n>`).

## Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint locally and in CI.

```text
<type>(<optional scope>): <imperative summary, lower case, no period>

SL-<n>
<one to three short lines of reason, when not obvious>
```

The slice ID (`SL-<n>`) is the first line of the body.

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Explain the reason in the body when it is not obvious. The pull request title names the increment.

## Before pushing

```bash
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
```

The git hooks are part of the workflow. Do not bypass them with `--no-verify`.

## Code conventions

- TypeScript is strict. `any` is an error and unused variables are errors unless prefixed with `_`.
- Import with the `@/` alias for anything under `src/`. Import order is enforced by Prettier.
- No `console.log`. `console.warn` and `console.error` are allowed.
- Tests sit next to the code as `*.test.ts(x)`.
