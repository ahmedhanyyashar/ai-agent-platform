# Browser and narrow-screen matrix

**Development stack, not staging.** The journeys ran against `next dev`, the worker, the gateway and
the development database (`docker/compose.yaml`). They show how the built screens behave, not how
the deployed service behaves.

Run on 2026-12-17 with `CI=1 pnpm exec playwright test --project=chromium --project=narrow --project=firefox --project=webkit`,
all four projects on this machine (Playwright's Chromium 1255, Firefox 1572 and WebKit 2388).

## Target

The primary journeys pass on every supported browser and at 360 px width, with no horizontal
scrolling.

## Projects

| Project  | Engine and size            | Where it runs     |
| -------- | -------------------------- | ----------------- |
| chromium | Chromium, desktop          | Locally and in CI |
| narrow   | Chromium, 360 x 740, touch | Locally and in CI |
| firefox  | Firefox, desktop           | Locally and in CI |
| webkit   | WebKit (Safari), desktop   | Locally and in CI |

`playwright.config.ts` lists firefox, webkit and narrow when `CI` is set, so the local run sets it.
The `journeys` job in `.github/workflows/ci.yml` installs the browsers and runs `pnpm test:e2e`
with CI set.

## Results

The narrow, firefox and webkit projects run the primary specs: sign-in, agents, dashboard, runs,
layout, privacy, creation, draft, connections, connect, schedule and chat. Chromium runs the whole
set. 82 tests passed: 25 on chromium, 19 on narrow, 19 on firefox, 19 on webkit; 0 failed, 0
skipped. The first full run failed 1 test on firefox and 6 on webkit; the causes are under
Findings and were fixed in the specs.

| Spec (tests)                                                | chromium | narrow | firefox | webkit |
| ----------------------------------------------------------- | -------- | ------ | ------- | ------ |
| Sign in with the demo, guard, sign out (`sign-in`)          | pass     | pass   | pass    | pass   |
| Edit, pause, resume, delete an agent (`agents`)             | pass     | pass   | pass    | pass   |
| Dashboard summary (`dashboard`)                             | pass     | pass   | pass    | pass   |
| Run completes, events resume, failed run (`runs`, 3)        | pass     | pass   | pass    | pass   |
| No surface scrolls horizontally (`layout`)                  | pass     | pass   | pass    | pass   |
| Privacy and terms without signing in (`privacy`)            | pass     | pass   | pass    | pass   |
| Template without a reasoning service (`creation`)           | pass     | pass   | pass    | pass   |
| Draft review (`draft`, 4)                                   | pass     | pass   | pass    | pass   |
| Disconnect an app, agent needs a connection (`connections`) | pass     | pass   | pass    | pass   |
| Connect return banners (`connect`, 2)                       | pass     | pass   | pass    | pass   |
| Schedule editor and due run (`schedule`, 2)                 | pass     | pass   | pass    | pass   |
| Chat declines a write, reports a missing service (`chat`)   | pass     | pass   | pass    | pass   |

Chromium also passed the specs outside the primary set: accessibility (2), account-deletion,
operator, suspension. These do not run on the other projects.

"No surface scrolls horizontally" measures `scrollWidth - clientWidth` of each surface at the width
of the project; at 360 px it found no overflow.

One test change came from the narrow run: the `connections` spec matched the needs-connection text
without a region, and at 360 px the text resolved to two elements, which fails strict matching. The
check is now scoped to the main region.

## Journey to spec map

| Journey                                     | Specs that cover it                                           | Coverage                                                                      |
| ------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| J-1 Sign up, reach a dashboard              | `sign-in` (demo sign-in, guard, sign out), `dashboard`        | Demo path only; no identity-provider sign-up (not producible)                 |
| J-2 Create an agent from a description      | `creation`, `draft` (question, failed draft and retry, quota) | Covered; the sessions are scripted at the route (no reasoning service)        |
| J-3 Review, edit and save a generated agent | `agents`, `draft` (assumptions, required field marked, save)  | Covered; the save answer is scripted; leaving with unsaved changes not walked |
| J-4 Connect an app an agent needs           | `connections`, `connect` (demo refusal, approved return)      | Return banner covered; the approval at the app is not producible              |
| J-5 Run an agent now and read the result    | `runs` (completes with events, events resume, failed run)     | Covered                                                                       |
| J-6 Schedule an agent, run unattended       | `schedule` (editor, next due time, due run, past date named)  | Covered, including a due run started by the worker                            |

Run on 2026-12-17: `draft` (4), `connect` (2) and `schedule` (2) passed on all four projects.

Not producible, with the missing input:

- J-1 identity-provider sign-up: `AUTH_PROVIDERS` is not set on the stack, so no provider button
  shows. It needs an HTTPS OpenID Connect issuer that the development server trusts (discovery runs
  without insecure requests) and its client id and secret.
- J-2 and J-3 with a real model: `MODEL_PROVIDER`, `MODEL_NAME` and `MODEL_API_KEY`; the sessions
  are scripted instead, so the draft content is not evidence.
- J-4 authorization at the app: `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` (or Slack or Notion),
  and a non-demo account; with no client the Connect link is not offered, and a demo account is
  refused. The approved return is scripted at the start route.
- J-6 due run: now covered. The earlier spec moved `next_due_at` and `schedule_cursor` back but not
  the saved version. The scheduler answers only due times after the later of the cursor and the
  version's creation time, so a schedule saved a moment ago never answers a time before that moment.
  The worker and its scheduler loop (15 s) do start with the Playwright config. The spec now also
  moves the version's `created_at` back and waits for the run with its `due_at`.

## Findings

- The browser support requirement names the latest two major versions of four major browsers. The matrix runs three engines
  (Chromium covers Chrome and Edge) at the version Playwright pins, not two versions of each. The
  target is not fully evidenced.
- The first firefox and webkit run failed 7 tests, all in how the specs waited, not in the screens:
  `chat`, `connections`, `creation`, `connect` and `schedule` went on before the demo sign-in had
  finished, so on webkit the next page load cut the sign-in short (no session, or no demo account
  yet); they now wait for the sign-in to land on `/`. The `draft` specs filled and submitted the
  form before the page had hydrated, which on webkit submitted it natively; they now wait for the
  network to be idle first. `connections` navigated while the refresh after a disconnect was still
  running; it now waits for idle. A real visitor who submits the creation form before hydration on
  a slow connection could meet the same native submit; this was not changed.

## Not run

- Real devices, other device sizes than 360 x 740 and browser versions older than the one
  Playwright pins: they need the devices or the older builds.
- Browsers outside Playwright's three engines (Chrome and Edge as installed products): not
  installed as test targets here.
