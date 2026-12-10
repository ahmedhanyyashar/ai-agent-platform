# Browser and narrow-screen matrix

**Development stack, not staging.** The journeys ran against `next dev`, the worker, the gateway and
the development database (`docker/compose.yaml`). They show how the built screens behave, not how
the deployed service behaves.

Run on 2026-12-10 with `CI=1 pnpm exec playwright test --project=chromium --project=narrow`.

## Target

The primary journeys pass on every supported browser and at 360 px width, with no horizontal
scrolling.

## Projects

| Project  | Engine and size            | Where it runs          |
| -------- | -------------------------- | ---------------------- |
| chromium | Chromium, desktop          | Locally and in CI      |
| narrow   | Chromium, 360 x 740, touch | Locally and in CI      |
| firefox  | Firefox, desktop           | In CI, not run locally |
| webkit   | WebKit (Safari), desktop   | In CI, not run locally |

Firefox and webkit are not run on the development machine by decision. `playwright.config.ts`
lists both, plus the narrow project, when `CI` is set, and the `journeys` job in
`.github/workflows/ci.yml` installs the browsers and runs `pnpm test:e2e` with CI set. This was
read, not run. No result for firefox or webkit exists in this report.

## Results

The narrow, firefox and webkit projects run the primary specs: sign-in, agents, dashboard, runs,
layout, privacy, creation, connections and chat. Chromium runs the whole set. 16 tests passed on
chromium and 11 on narrow, 27 in all, 0 failed, 0 skipped.

| Spec (tests)                                                | chromium | narrow | firefox | webkit  |
| ----------------------------------------------------------- | -------- | ------ | ------- | ------- |
| Sign in with the demo, guard, sign out (`sign-in`)          | pass     | pass   | CI only | CI only |
| Edit, pause, resume, delete an agent (`agents`)             | pass     | pass   | CI only | CI only |
| Dashboard summary (`dashboard`)                             | pass     | pass   | CI only | CI only |
| Run completes, events resume, failed run (`runs`, 3)        | pass     | pass   | CI only | CI only |
| No surface scrolls horizontally (`layout`)                  | pass     | pass   | CI only | CI only |
| Privacy and terms without signing in (`privacy`)            | pass     | pass   | CI only | CI only |
| Template without a reasoning service (`creation`)           | pass     | pass   | CI only | CI only |
| Disconnect an app, agent needs a connection (`connections`) | pass     | pass   | CI only | CI only |
| Chat declines a write, reports a missing service (`chat`)   | pass     | pass   | CI only | CI only |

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

Run on 2026-12-10: 25 tests passed on chromium (new: `draft` 4, `connect` 2, `schedule` 2). The new
specs also passed on narrow (8 tests). `draft`, `connect` and `schedule` are in the primary pattern
and run on firefox and webkit in CI only.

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
- Creation, connections and chat now run on narrow, firefox and webkit; only narrow has a result.
- Firefox and webkit results are open until the CI `journeys` job has run.

## Not run

- Firefox and webkit, locally (by decision; they run in CI).
- Real devices and browser versions older than the one Playwright pins.
