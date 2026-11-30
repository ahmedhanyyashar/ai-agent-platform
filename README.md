# Agent Platform

Describe a chore and an agent does it. A user writes what they want in plain words, reviews the agent the platform drafts, connects the apps it needs and lets it run by hand or on a schedule. Every run shows its events live, its result in the output format the agent was given, and, when it fails, what happened and what to do next.

The platform is a web application with a run worker and an action gateway. Agents act only through the gateway, within the permissions saved with the agent, and the gateway is the only component that holds app credentials.

## Demo

[![The demo: sign-in, dashboard, agents, runs, results, notifications, apps](docs/images/demo.gif)](docs/images/demo.mp4)

Try the demo on the sign-in page starts a throwaway account with a sample workspace of mail, documents and chat apps.

## Screenshots

| Dashboard                                          | Agents                                                         |
| -------------------------------------------------- | -------------------------------------------------------------- |
| ![Dashboard](docs/images/dashboard.light.png)      | ![Agents](docs/images/agents.light.png)                        |
| **Agent**                                          | **Run result**                                                 |
| ![Agent](docs/images/agent.light.png)              | ![Run result](docs/images/run-result.light.png)                |
| **Failed run**                                     | **Apps**                                                       |
| ![Failed run](docs/images/run-failed.light.png)    | ![Apps](docs/images/apps.light.png)                            |
| **Dark theme**                                     | **Phone**                                                      |
| ![Dashboard, dark](docs/images/dashboard.dark.png) | ![Dashboard on a phone](docs/images/dashboard.phone.light.png) |

## Run it locally

You need Node.js, pnpm and Docker.

```sh
cp .env.example .env
docker compose -f docker/compose.yaml up -d --wait
pnpm install
pnpm db:migrate
pnpm dev
```

`pnpm dev` serves the web application on http://localhost:3000 and starts the worker (port 4001) and the gateway (port 4002). Open the sign-in page and choose Try the demo.

Settings are in `.env` (the template is `.env.example`):

- Sign-in providers: `AUTH_PROVIDERS` and `ALLOWED_IDENTITIES`. Without them only the demo sign-in is offered. `OPERATOR_IDENTITIES` lists who may sign in at `/operator`.
- Reasoning service: `MODEL_PROVIDER` (`openai`, `anthropic` or `google`), `MODEL_NAME` and `MODEL_API_KEY`. Without all three, creating agents from a description, chat answers and runs of configured agents report that the service is unavailable.
- Apps: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET`, `NOTION_CLIENT_ID` and `NOTION_CLIENT_SECRET`. An app without its client settings is listed as not available; the sample apps need none.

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

The browser journeys run against the development stack (database up and migrated), one project at a time:

```sh
pnpm test:e2e --project=chromium
pnpm test:e2e --project=firefox
pnpm test:e2e --project=webkit
pnpm test:e2e --project=narrow
```

## Documentation

Everything is under [docs](docs/README.md), which says when to read each document.

- [Discovery](docs/discovery/brief.md) and [strategy](docs/strategy/strategy.md): the problem, the users, the business model and the scope.
- [Definition](docs/definition): glossary, domain (actors, entities, lifecycles, rules), requirements (capabilities, journeys, quality targets) and decisions.
- [Experience design](docs/experience-design): research, structure and flows, the design system, patterns, content, screens, previews and evaluation.
- [Architecture](docs/architecture.md) and [system design](docs/system-design): how the system is built, its interfaces, threats and decisions.
- [Planning](docs/planning): the plan (order, spikes, release and verification plans) and the slices.
- [Build](docs/build): the blueprint, decisions, slice records and increment reviews; conventions are in [CONTRIBUTING](CONTRIBUTING.md).
- [Backlog](docs/backlog.md): every family of the product map with what the product does about it.

`AGENTS.md` and `CONTRIBUTING.md` hold the working rules for contributors.
