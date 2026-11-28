## Commands

| Command             | Use                                      |
| ------------------- | ---------------------------------------- |
| `pnpm dev`          | Development server on port 3000          |
| `pnpm lint`         | ESLint                                   |
| `pnpm format:check` | Prettier check (`pnpm format` to fix)    |
| `pnpm typecheck`    | Route type generation and `tsc --noEmit` |
| `pnpm test`         | Vitest, single run                       |
| `pnpm build`        | Production build                         |

Run lint, format check, typecheck and tests before declaring a change done.

## Git

- Conventional Commits, one pull request per increment, rebase merge. Details are in [CONTRIBUTING.md](CONTRIBUTING.md).
- Never bypass the hooks (`--no-verify`).
- Do not commit environment files, and do not edit `pnpm-lock.yaml` by hand.

## Next.js

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
