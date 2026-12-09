# Accessibility audit

**Development stack, not staging.** The audit ran against `next dev`, the worker, the gateway and
the development database (`docker/compose.yaml`), signed in with the demo account. It shows how
the built screens behave, not how the deployed service behaves.

Run on 2026-12-10 with `pnpm audit:a11y`. The pipeline runs the same command as the
`accessibility` stage in `ops/pipeline/stages.json`, and CI runs it with the other journeys.

## Target

Zero WCAG 2.2 level AA failures on every surface (NFR-12).

## Engine

axe-core, already a dependency, run inside Playwright by `tests/e2e/support/axe.ts` with the tags
`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`. The spec is
`tests/e2e/journeys/accessibility.spec.ts`. Every surface and state below is audited in the light
and in the dark scheme. A failure is reported as `surface (scheme) rule: selector`.

## Result

0 failures against a target of 0, in 2 schemes for each of the 36 surface-states below (72 audits).
The first run of the 36 found one failure, fixed before this result (see Fixes).

| Surface or state                      | Route                  | Failures |
| ------------------------------------- | ---------------------- | -------- |
| Sign-in                               | `/sign-in`             | 0        |
| Operator sign-in                      | `/operator/sign-in`    | 0        |
| Privacy and terms                     | `/privacy`             | 0        |
| Home, first visit (no agents)         | `/`                    | 0        |
| Agents, none yet                      | `/agents`              | 0        |
| Home with agents and runs             | `/`                    | 0        |
| Agents list                           | `/agents`              | 0        |
| Create agent                          | `/agents/new`          | 0        |
| Agent                                 | `/agents/:id`          | 0        |
| Agent chat                            | `/agents/:id/chat`     | 0        |
| Runs                                  | `/runs`                | 0        |
| Run, running with events              | `/runs/:id`            | 0        |
| Apps                                  | `/apps`                | 0        |
| Notifications                         | `/notifications`       | 0        |
| Account                               | `/account`             | 0        |
| Delete agent dialog                   | `/agents/:id`, Setup   | 0        |
| Agent, paused                         | `/agents/:id`, Setup   | 0        |
| Disconnect dialog                     | `/apps`                | 0        |
| Delete account dialog                 | `/account`             | 0        |
| Sign-in, provider unavailable         | `/sign-in?reason=`     | 0        |
| Sign-in, identity has no account      | `/sign-in?reason=`     | 0        |
| Sign-in, demo sign-ups paused         | `/sign-in`             | 0        |
| Create agent, clarifying question     | `/agents/new`          | 0        |
| Create agent, own answer              | `/agents/new`          | 0        |
| Create agent, writing the draft       | `/agents/new`          | 0        |
| Create agent, could not write a draft | `/agents/new`          | 0        |
| Create agent, agent limit             | `/agents/new`          | 0        |
| Draft review                          | `/agents/new`          | 0        |
| Run, queued                           | `/runs/:id`            | 0        |
| Run, cancelled                        | `/runs/:id`            | 0        |
| Run, live updates interrupted         | `/runs/:id`            | 0        |
| Agent, schedule editing               | `/agents/:id`, Setup   | 0        |
| Chat, conversation                    | `/agents/:id/chat`     | 0        |
| Chat, service not available           | `/agents/:id/chat`     | 0        |
| Apps, connected banner                | `/apps?connected=`     | 0        |
| Operator console                      | `/operator?q=:account` | 0        |

The keyboard spec in the same file also passes: sign-in with Tab and Enter, the delete dialog opens
with focus on "Keep agent", Escape closes it and returns focus to the button.

## Not covered by the automated audit

How the new states are produced: sign-in banners from the `reason` address parameter and a
support count row; run states from seeded run rows and an aborted stream request; the create agent
and draft review states from the creation route answered in the browser (`page.route`), because the
stack has no reasoning service, so the screen is drawn from a scripted session and not from a model
answer; chat from the stack's own answers; the apps banner from `?connected=`.

These states of the screens document are not audited, each with the input it needs:

- Sign-in, session ended banner: the screen has no such banner yet (no code reads a session end
  into the sign-in page).
- Sign-in, provider refused by a real provider: needs an identity provider that answers a denied
  sign-in; the stack has none. The two refusal banners above use the same markup.
- Create agent, agent limit before any typing: the screen shows the limit only as the error after
  Continue (audited above); the screen before typing has no limit state.
- Run, partly completed: the run statuses are queued, running, completed, failed, cancelled and
  skipped; no partly completed status exists.
- Agent, leaving guard dialog: the guard is the browser's own `beforeunload` prompt, which has no
  page markup to audit.
- Home loading: the skeleton of `loading.tsx` shows only while the server answers slowly; the stack
  has no input that holds a page render.
- Home section error banners: the home page has no per-section banner; a render failure shows the
  route error screen, which needs a failing database call in the page render.
- Agent card menu: the agent card has no menu.
- Apps, reconnected banner naming the agents that work again with Run it now: the page shows
  "Connected." only; no banner names agents.
- Chat, an answer from the reasoning service: needs a model that answers the question; the stack
  has none.

## Not run

- Keyboard pass of J-1 to J-6 by a person (manual). Not run. Only the two automated keyboard checks
  above ran.
- Screen-reader pass of J-1 to J-6 by a person (manual). Not run.

NFR-12 asks for both manual passes, so NFR-12 is not yet evidenced in full. Axe finds only part of
the success criteria; criteria that need judgement (1.3.3, 1.4.5, 2.4.x order, 3.3.x) are covered
only by those manual passes.

## Fixes

One failure found by the added states, fixed in `src/components/ui/button.tsx`:

- `color-contrast: .hover\:bg-primary\/80`, light scheme, "Create agent, agent limit": the primary
  button, hovered by the pointer that had just clicked it, showed white text on `primary/80`, a
  lighter blue below 4.5:1. Hover now uses the darker `primary-hover` token, so the contrast rises
  on hover. Every primary button had the same hover, not only this state.
