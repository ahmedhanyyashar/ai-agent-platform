# Accessibility audit

**Development stack, not staging.** The audit ran against `next dev`, the worker, the gateway and
the development database (`docker/compose.yaml`), signed in with the demo account. It shows how
the built screens behave, not how the deployed service behaves.

Rerun on 2026-12-17 with `pnpm audit:a11y`: 0 failures on all 88 audits, and the keyboard spec
passed (2 tests, 1.9 min). The pipeline runs the same command as the
`accessibility` stage in `ops/pipeline/stages.json`, and CI runs it with the other journeys.

## Target

Zero WCAG 2.2 level AA failures on every surface.

## Engine

axe-core, already a dependency, run inside Playwright by `tests/e2e/support/axe.ts` with the tags
`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`. The spec is
`tests/e2e/journeys/accessibility.spec.ts`. Every surface and state below is audited in the light
and in the dark scheme. A failure is reported as `surface (scheme) rule: selector`.

## Result

0 failures against a target of 0, in 2 schemes for each of the 44 surface-states below (88 audits).
The first runs found four failures, fixed before this result (see Fixes).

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
| Sign-in, session ended                | `/sign-in?reason=`     | 0        |
| Create agent, quota used              | `/agents/new`          | 0        |
| Run, partly completed                 | `/runs/:id`            | 0        |
| Agents, card menu open                | `/agents`              | 0        |
| Agents, delete confirmation           | `/agents`              | 0        |
| Agent, leaving dialog                 | `/agents/:id`, Setup   | 0        |
| Apps, agents work again               | `/apps?connected=`     | 0        |
| Account menu open                     | `/agents`              | 0        |

The keyboard spec in the same file also passes: sign-in with Tab and Enter, the delete dialog opens
with focus on "Keep agent", Escape closes it and returns focus to the button.

## Not covered by the automated audit

How the new states are produced: sign-in banners from the `reason` address parameter and a
support count row; run states from seeded run rows and an aborted stream request; the create agent
and draft review states from the creation route answered in the browser (`page.route`), because the
stack has no reasoning service, so the screen is drawn from a scripted session and not from a model
answer; chat from the stack's own answers; the apps banner from `?connected=`, with and without an
agent that uses the app; the quota state from the three agents of the account, which is the
agents quota; partly completed from a failed run row with one succeeded event; the card menu and
the leaving dialog and the account menu by clicking.

These states of the screens document are not audited, each with the input it needs:

- Sign-in, provider refused by a real provider: needs an identity provider that answers a denied
  sign-in; the stack has none. The two refusal banners above use the same markup.
- Home loading: the skeleton of `loading.tsx` shows only while the server answers slowly; the stack
  has no input that holds a page render.
- Home section error banners (Needs attention, Latest results, Coming up): need a failing database call
  in the page render; the stack cannot make one, so only the component test
  `src/components/section-error.test.tsx` reaches them.
- Chat, an answer from the reasoning service: needs a model that answers the question; the stack
  has none.

## Not run

- Keyboard pass of J-1 to J-6 by a person (manual). Not run. Only the two automated keyboard checks
  above ran.
- Screen-reader pass of J-1 to J-6 by a person (manual). Not run.

The accessibility requirement asks for both manual passes, so the accessibility requirement is not yet evidenced in full. Axe finds only part of
the success criteria; criteria that need judgement (1.3.3, 1.4.5, 2.4.x order, 3.3.x) are covered
only by those manual passes.

## Fixes

Four failures found by the added states. The first is fixed in `src/components/ui/button.tsx`:

- `color-contrast: .hover\:bg-primary\/80`, light scheme, "Create agent, agent limit": the primary
  button, hovered by the pointer that had just clicked it, showed white text on `primary/80`, a
  lighter blue below 4.5:1. Hover now uses the darker `primary-hover` token, so the contrast rises
  on hover. Every primary button had the same hover, not only this state.

The other two came from "Agents, card menu open", fixed at the component:

- `color-contrast: div[data-variant="destructive"]`, dark scheme: the Delete agent item used the
  `destructive` token, a button fill colour, as text. `src/components/ui/dropdown-menu.tsx` now
  uses the `danger` token for the item text and icon, which holds contrast in both schemes.
- `aria-hidden-focus: .group/sidebar-wrapper`, both schemes: the modal menu hid the whole page
  while its links stayed focusable. `src/components/agent-card-menu.tsx` now opens the menu
  non-modal (`modal={false}`); it still closes on Escape and on a click outside.

The fourth came from "Account menu open": the same `aria-hidden-focus: .group/sidebar-wrapper`,
both schemes. `src/components/account-menu.tsx` now opens the menu non-modal as well.
