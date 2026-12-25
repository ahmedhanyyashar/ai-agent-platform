# Agent Platform

Describe a chore and an agent does it. A user writes what they want in plain words, reviews the agent the platform drafts, connects the apps it needs and lets it run by hand or on a schedule. Every run shows its events live, its result in the output format the agent was given, and, when it fails, what happened and what to do next.

The platform is a web application with a run worker and an action gateway. Agents act only through the gateway, within the permissions saved with the agent, and the gateway is the only component that holds app credentials.

## Demo

![A walk through the app: sign in, create an agent from a description, then the dashboard, agents, runs, results, notifications, apps and account](docs/images/demo.gif)

[Demo as MP4](docs/images/demo.mp4) · [Screenshots](docs/images) (light, dark and phone)

The creation steps replay saved model outputs from [the usability pass](docs/evidence/usability-pass.md), not a live model call.

## What runs where

- Web application (Next.js, port 3000): screens, sign-in, agent creation, chat and the operator console. Drafts and chat answers come from the reasoning service (Gemini through the Vercel AI SDK, behind `src/modules/model-gateway`).
- Run worker (port 4001): takes runs from the queue (pg-boss on PostgreSQL), runs the step loop, and keeps the saved partial result of a run that fails.
- Action gateway (port 4002): the only holder of app credentials; checks the run token and permissions and journals every action.
- PostgreSQL: accounts, agents, runs, results, the queue and the journal.
- No hosted copy exists. The staging design, not yet deployed, runs the web service at zero minimum instances and the backend at one always-running instance, on a shared-core database; see [ops/infra](ops/infra/README.md).

## Run it locally

You need Node.js, pnpm and Docker.

```sh
cp .env.example .env
docker compose -f docker/compose.yaml up -d --wait
pnpm install
pnpm db:migrate
pnpm dev
```

`pnpm dev` first starts the database container if it is not running, then serves the web application on http://localhost:3000 and starts the worker (port 4001) and the gateway (port 4002). Open the sign-in page and choose Try the demo: the new demo account has three sample agents with their run history. Creating an agent from a description needs the reasoning service; the rest of the demo works without it.

The database is needed before the first `pnpm db:migrate`, which is why the steps above start it; later sessions need only `pnpm dev`.

A production start (`pnpm build`, then `pnpm start`) needs `TRUSTED_PROXY_HOPS` in `.env`: the number of proxies in front of the web application. Set `TRUSTED_PROXY_HOPS=0` for a local start with none. Without it the server stops at start and names the setting.

Settings are in `.env` (the template is `.env.example`):

- Sign-in providers: `AUTH_PROVIDERS` and `ALLOWED_IDENTITIES`. Without them only the demo sign-in is offered. `OPERATOR_IDENTITIES` lists who may sign in at `/operator`.
- Reasoning service: `MODEL_PROVIDER` (`openai`, `anthropic` or `google`), `MODEL_NAME` and `MODEL_API_KEY`. The project is developed and measured with Gemini (`MODEL_PROVIDER=google`, `MODEL_NAME=gemini-3.5-flash`) on a free-tier key. Without all three, creating agents from a description, chat answers and runs of configured agents report that the service is unavailable. A call the provider refuses (for example a spent quota) is a failed model call, shown as a failure with a retry.
- Apps: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET`, `NOTION_CLIENT_ID` and `NOTION_CLIENT_SECRET`. An app without its client settings is listed as not available; the sample apps need none.
- Visitor analytics: `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (default `https://eu.i.posthog.com`) and `NEXT_PUBLIC_POSTHOG_REPLAY` (`1` records sessions with all inputs and text masked). Without the key nothing is loaded or sent. They are read at build time. What is collected is in [docs/analytics.md](docs/analytics.md).

Stop with Ctrl+C and `docker compose -f docker/compose.yaml down`.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm scan:secrets
```

Integration tests use their own database:

```sh
docker compose -f docker/compose.test.yaml up -d --wait
pnpm test:integration
docker compose -f docker/compose.test.yaml down
```

The browser journeys run against the development stack (database up and migrated). Locally they run on chromium only; the firefox, webkit and 360 px projects are added when the `CI` variable is set, so the matrix runs in CI.

```sh
pnpm test:e2e
```

## Documentation

- [Architecture](docs/architecture.md): how the system is built, where code lives and the rules between folders.
- [Analytics](docs/analytics.md): what visitor analytics collects, how to turn it off and how to check it.
- [Known limitations](docs/known-limitations.md): what the product does not do yet.
- [Evidence](docs/evidence): accessibility, browser matrix, cost, draft quality, briefing, load, recovery drills and the usability pass with the real model.
- [Contributing](CONTRIBUTING.md): commands, naming, tests and commits.
- `AGENTS.md` holds the working rules for coding agents.
