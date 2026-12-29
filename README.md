# Agent Platform

Describe a chore and an agent does it. A user writes what they want in plain words, reviews the agent the platform drafts, connects the apps it needs and lets it run by hand or on a schedule. Every run shows its events live, its result in the output format the agent was given, and, when it fails, what happened and what to do next.

The platform is a web application with a run worker and an action gateway. Agents act only through the gateway, within the permissions saved with the agent, and the gateway is the only component that holds app credentials.

## Demo

![A walk through the app: sign in, create an agent from a description, then the dashboard, agents, runs, results, notifications, apps and account](docs/images/demo.gif)

[Demo as MP4](docs/images/demo.mp4) · [Screenshots](docs/images) (light, dark and phone)

The creation steps replay [saved outputs of a real model](tests/fixtures/usability-pass), not a live model call.

## What runs where

- Web application (Next.js, port 3000): screens, sign-in, agent creation, chat and the operator console. Drafts and chat answers come from the reasoning service (Gemini through the Vercel AI SDK, behind `src/modules/model-gateway`).
- Run worker (port 4001): takes runs from the queue (pg-boss on PostgreSQL), runs the step loop, and keeps the saved partial result of a run that fails.
- Action gateway (port 4002): the only holder of app credentials; checks the run token and permissions and journals every action.
- PostgreSQL: accounts, agents, runs, results, the queue and the journal.
- No hosted copy exists. The staging design, not yet deployed, runs the web service at zero minimum instances and the backend at one always-running instance, on a shared-core database; see [ops/infra](ops/infra/README.md).

## Run it locally

You need Node.js, pnpm and Docker.

For the demo, one command after `pnpm install`:

```sh
pnpm demo
```

It creates `.env` from the template if there is none, starts the database, applies the migrations, runs the three services and prints the addresses. The sign-in page then offers both roles without a password: Try the demo for an account holder, and Open the operator console for the operator. The operator button exists only in this run: it needs `DEMO_OPERATOR=1`, a development server and a localhost address. Ctrl+C stops the services; `docker compose -f docker/compose.yaml stop` stops the database and keeps its data.

To set up and run by hand:

```sh
cp .env.example .env
docker compose -f docker/compose.yaml up -d --wait
pnpm install
pnpm db:migrate
pnpm dev
```

`pnpm dev` first starts the database container if it is not running, then serves the web application on http://localhost:3000 and starts the worker (port 4001) and the gateway (port 4002). Open the sign-in page and choose Try the demo: the new demo account has three sample agents with their run history. The demo needs no reasoning service: a script answers for demo accounts, reading the sample apps and saying in each reply that it is scripted. `DEMO_REPLIES=live` sends them to the reasoning service instead. The home page offers a short tour of the screens, and Help opens the user guide at `/guide`, which also follows one run through the source.

The database is needed before the first `pnpm db:migrate`, which is why the steps above start it; later sessions need only `pnpm dev`.

A production start (`pnpm build`, then `pnpm start`) needs `TRUSTED_PROXY_HOPS` in `.env`: the number of proxies in front of the web application. Set `TRUSTED_PROXY_HOPS=0` for a local start with none. Without it the server stops at start and names the setting.

Settings are in `.env` (the template is `.env.example`):

- Sign-in providers: `AUTH_PROVIDERS` and `ALLOWED_IDENTITIES`. Without them only the demo sign-in is offered. `OPERATOR_IDENTITIES` lists who may sign in at `/operator`.
- Reasoning service: `MODEL_PROVIDER` (`openai`, `anthropic` or `google`), `MODEL_NAME` and `MODEL_API_KEY`. The project is developed and measured with Gemini (`MODEL_PROVIDER=google`, `MODEL_NAME=gemini-3.5-flash`) on a free-tier key. Without all three, creating agents from a description, chat answers and runs of configured agents report that the service is unavailable. A call the provider refuses (for example a spent quota) is a failed model call, shown as a failure with a retry.
- Apps: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, `SLACK_CLIENT_ID` and `SLACK_CLIENT_SECRET`, `NOTION_CLIENT_ID` and `NOTION_CLIENT_SECRET`. An app without its client settings is listed as not available; the sample apps need none.
- Visitor analytics: `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (default `https://eu.i.posthog.com`) and `NEXT_PUBLIC_POSTHOG_REPLAY` (`1` records sessions with all inputs and text masked). Without the key nothing is loaded or sent. They are read at build time. What is collected is under [Visitor analytics](#visitor-analytics).

Stop with Ctrl+C and `docker compose -f docker/compose.yaml down`.

## Visitor analytics

The demo counts how far visitors get through its main journey. It uses PostHog, and only when `NEXT_PUBLIC_POSTHOG_KEY` is set at build time. All of the code that talks to PostHog is in [src/lib/analytics.ts](src/lib/analytics.ts).

### What is collected

- One page view per route change.
- The events below, each with at most one property from a fixed list of values.
- Every event carries the property `product` with the value `ai-agent-platform`.
- The browser's standard request data that PostHog records with any event (user agent, screen size, referrer).

### What is not collected

- No cookie and no local or session storage entry from analytics. PostHog runs in cookieless server hash mode: the visitor id is derived on PostHog's server from request data and a rotating salt, so a funnel holds across full page loads and no id is kept on the device.
- No identification of a person: no account id, email or name, and no person profiles.
- No autocapture: clicks, form values and text typed are not read.
- No session replay unless `NEXT_PUBLIC_POSTHOG_REPLAY=1`. When on, all inputs and all text are masked.

Ids are stripped from every event path: the current URL, the path and the referrer of every event, page views included, carry `:id` in place of any id.

Because nothing is stored on the visitor's device, there is no consent banner.

The PostHog project must have the cookieless server hash mode setting set to Stateless (project settings, Web analytics). With it off, PostHog ignores every event this app sends.

### Settings

| Variable                     | Meaning                                                    |
| ---------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_POSTHOG_KEY`    | Project key. Unset turns analytics off.                    |
| `NEXT_PUBLIC_POSTHOG_HOST`   | Where events are sent. Default `https://eu.i.posthog.com`. |
| `NEXT_PUBLIC_POSTHOG_REPLAY` | `1` turns on masked session replay. Default off.           |

The app sets no Content-Security-Policy header, so no origin is allowed or refused for PostHog. A deployment that adds one must allow the host (and, with replay on, its assets host) only when the key is set.

### Events and funnel

In journey order:

| Step | Event                 | Fires when                                            | Property                                          |
| ---- | --------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| 1    | `demo_entry_click`    | The visitor chooses Try the demo on the sign-in page. | none                                              |
| 2    | `agent_create_submit` | A description is sent on the create-agent page.       | none                                              |
| 3    | `agent_save`          | The drafted agent is saved.                           | none                                              |
| 4    | `run_start`           | A run is started with Run now.                        | none                                              |
| 5    | `run_steps_show`      | The first step of a run appears.                      | none                                              |
| 6    | `run_finish`          | A run page shows a finished run.                      | `status`: completed, failed, cancelled or skipped |

`run_finish` also fires when a finished run is opened later, so it counts views of finished runs, not only runs finished while watched.

### Turn it off

Leave `NEXT_PUBLIC_POSTHOG_KEY` unset (or remove it) and rebuild. The browser then loads no PostHog code and makes no request to it.

### Verify

1. Build with a test key and a host that records requests, for example `NEXT_PUBLIC_POSTHOG_KEY=phc_test NEXT_PUBLIC_POSTHOG_HOST=http://localhost:9999 pnpm build`.
2. Walk the journey and check that the host receives the events above in order, each with `product`.
3. In the browser's storage panel, check that analytics wrote no cookie, local storage or session storage entry.
4. Build without the key and check that the network panel shows no request to the host.

Events are sent one request each, at once, not in a batch, so a page view is stored even when the next page load follows within a second.

#### End-to-end tests

- posthog-js drops every event from a headless browser. A test that expects events must hide `navigator.webdriver` and `navigator.userAgentData` and set a user agent without `HeadlessChrome`.
- A production start (`pnpm start`) refuses to run without `TRUSTED_PROXY_HOPS`. For a local start with no proxy in front, set `TRUSTED_PROXY_HOPS=0`.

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
- [User guide](content/guide): how to use the product, served at `/guide`.
- [Known limitations](docs/known-limitations.md): what the product does not do yet.
- [Contributing](CONTRIBUTING.md): commands, naming, tests and commits.
- `AGENTS.md` holds the working rules for coding agents.
