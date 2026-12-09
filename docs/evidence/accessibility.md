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

0 failures against a target of 0, in 2 schemes for each of the 20 surface-states below (40 audits).

| Surface or state              | Route                  | Failures |
| ----------------------------- | ---------------------- | -------- |
| Sign-in                       | `/sign-in`             | 0        |
| Operator sign-in              | `/operator/sign-in`    | 0        |
| Privacy and terms             | `/privacy`             | 0        |
| Home, first visit (no agents) | `/`                    | 0        |
| Agents, none yet              | `/agents`              | 0        |
| Home with agents and runs     | `/`                    | 0        |
| Agents list                   | `/agents`              | 0        |
| Create agent                  | `/agents/new`          | 0        |
| Agent                         | `/agents/:id`          | 0        |
| Agent chat                    | `/agents/:id/chat`     | 0        |
| Runs                          | `/runs`                | 0        |
| Run, running with events      | `/runs/:id`            | 0        |
| Apps                          | `/apps`                | 0        |
| Notifications                 | `/notifications`       | 0        |
| Account                       | `/account`             | 0        |
| Delete agent dialog           | `/agents/:id`, Setup   | 0        |
| Agent, paused                 | `/agents/:id`, Setup   | 0        |
| Disconnect dialog             | `/apps`                | 0        |
| Delete account dialog         | `/account`             | 0        |
| Operator console              | `/operator?q=:account` | 0        |

The keyboard spec in the same file also passes: sign-in with Tab and Enter, the delete dialog opens
with focus on "Keep agent", Escape closes it and returns focus to the button.

## Not covered by the automated audit

The development stack does not reach these states of the screens document, so they are not audited:

- Sign-in banners: demo sign-ups paused, session ended, provider refused (no identity provider in
  the stack).
- Create agent: clarifying question, writing the draft, could not write a draft, agent limit (no
  reasoning service in the stack).
- Draft review (SRF-4): needs a written draft.
- Run states: queued, cancelled, partly completed, live updates interrupted. Run states audited are
  running with events, and the failed run in the runs list.
- Agent: schedule editing, the leaving guard dialog.
- Home loading and section error banners, the agent card menu, the chat conversation states, and the
  apps "reconnected" banner.

Finding: these states are unaudited. Closing it needs seeded data or a fake reasoning service for
each state.

## Not run

- Keyboard pass of J-1 to J-6 by a person (manual). Not run. Only the two automated keyboard checks
  above ran.
- Screen-reader pass of J-1 to J-6 by a person (manual). Not run.

NFR-12 asks for both manual passes, so NFR-12 is not yet evidenced in full. Axe finds only part of
the success criteria; criteria that need judgement (1.3.3, 1.4.5, 2.4.x order, 3.3.x) are covered
only by those manual passes.

## Fixes

None needed: the audit found no failure.
