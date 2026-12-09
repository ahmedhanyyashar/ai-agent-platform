# Browser and narrow-screen matrix

**Development stack, not staging.** The journeys ran against `next dev`, the worker, the gateway and
the development database (`docker/compose.yaml`). They show how the built screens behave, not how
the deployed service behaves.

Run on 2026-12-10 with `CI=1 pnpm exec playwright test --project=chromium --project=narrow`.

## Target

The primary journeys pass on every supported browser and at 360 px width, with no horizontal
scrolling (NFR-11, UX-18).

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

The narrow project and the other two browser projects run the primary specs: sign-in, agents,
dashboard, runs, layout and privacy. Chromium runs the whole set: 16 tests passed on chromium and 8
on narrow, 24 in all, 0 failed, 0 skipped.

| Journey (spec)                                       | chromium | narrow | firefox | webkit  |
| ---------------------------------------------------- | -------- | ------ | ------- | ------- |
| Sign in with the demo, guard, sign out (`sign-in`)   | pass     | pass   | CI only | CI only |
| Edit, pause, resume, delete an agent (`agents`)      | pass     | pass   | CI only | CI only |
| Dashboard summary (`dashboard`)                      | pass     | pass   | CI only | CI only |
| Run completes, events resume, failed run (`runs`, 3) | pass     | pass   | CI only | CI only |
| No surface scrolls horizontally (`layout`)           | pass     | pass   | CI only | CI only |
| Privacy and terms without signing in (`privacy`)     | pass     | pass   | CI only | CI only |

Chromium also passed the specs outside the primary set: accessibility (2), account-deletion, chat,
connections, creation, operator, suspension. These do not run on the other projects.

"No surface scrolls horizontally" measures `scrollWidth - clientWidth` of each surface at the width
of the project; at 360 px it found no overflow.

## Findings

- NFR-11 names the latest two major versions of four major browsers. The matrix runs three engines
  (Chromium covers Chrome and Edge) at the version Playwright pins, not two versions of each. The
  target is not fully evidenced.
- The primary-set pattern covers sign-in, agents, dashboard, runs, layout and privacy. Creation
  (J-2), connections and chat are not run on firefox, webkit or narrow.
- Firefox and webkit results are open until the CI `journeys` job has run.

## Not run

- Firefox and webkit, locally (by decision; they run in CI).
- Real devices and browser versions older than the one Playwright pins.
