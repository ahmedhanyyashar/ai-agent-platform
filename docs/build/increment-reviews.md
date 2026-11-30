# Increment reviews

## Increment 1: skeleton and foundations

Slices SL-1, SL-3, SL-4 and SL-2 (the provider-free part), built as checkpoints CP-1 to CP-5. The tag `inc-1` closes CP-5.

| Criterion                                                    | State                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A no-op run crosses every unit and shows live in the browser | Demonstrated by an integration test across the web routes, the worker, the gateway and the store |
| It shows on staging                                          | Not demonstrated: the staging checkpoint (CP-39) waits for the hosting provider (SP-11)          |
| Isolation tests exist and fail when a policy is removed      | Generated two-account tests over every table                                                     |
| Telemetry is in place                                        | Correlation ids, redacted structured logs and metrics, with tests                                |

Fixes in this increment:

- Every route segment has an error boundary with the content document's unexpected-failure message and next actions; a failed refetch keeps the content shown (`src/components/error-state.test.tsx`).
- Times on every screen are shown in the account's time zone through one formatter (`src/lib/time.test.ts`, a time near midnight in Pacific/Auckland and America/Los_Angeles).
- The architecture's structure section has a codemap with the import boundaries.

## Increment 2: core path

Slices SL-5, SL-9, SL-6, SL-7, SL-8, SL-10, SL-11, SL-12, SL-13, SL-14, SL-47 and SL-49, built as checkpoints CP-6 to CP-18. The tag `inc-2` closes CP-18. Evidence per slice is in the [slice records](slice-records.md).

| Criterion                                                                                                   | State                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A visitor tries the demo, creates an agent from a template or a prompt, saves, runs it and reads the result | Demonstrated through the route handlers and the worker with a scripted reasoning service; not demonstrated with a real reasoning service  |
| The visitor watches events live                                                                             | Demonstrated by the stream route and the component tests; not viewed in a browser                                                         |
| On staging                                                                                                  | Not demonstrated: the staging checkpoint (CP-39) waits for the hosting provider (SP-11)                                                   |
| The owner connects GitHub                                                                                   | Authorization, vault storage and the perform path are tested against a fake transport; a connection to GitHub needs the owner's OAuth app |

Checks of the last checkpoint: lint, format check, type check, 58 unit and component tests, integration tests in 13 files, build and secret scan all pass.

Open items:

- The screens are not browser-checked: sign-in, home, agents, create and edit, apps, run.
- The sign-up pause (FR-91, FR-92) and the deletion of demo accounts (FR-89) belong to SL-28 and SL-48.
- FR-101 and FR-102 (links to items used and actions taken) wait for adapters that return links.
- The draft quality target (NFR-2, NFR-19) and the cost per run need the real reasoning service.

Build decisions BD-11 to BD-26 have status proposed. The owner items they carry: sign-in providers and the allow-list, the GitHub OAuth app, the reasoning service and its key, the daily run cap (P-16), and the hosting provider (SP-11).

## Increment 3: scheduling, connections and the dashboard

Slices SL-15 to SL-24, built as checkpoints CP-19 to CP-28, with the Playwright set-up and the revocation checkpoint between them. The tag `inc-3` closes CP-28. Evidence per slice is in the [slice records](slice-records.md).

| Criterion                                                                          | State                                                                                                                                   |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| A schedule queues, skips or records a missed run once, whatever the instance count | Demonstrated by integration tests with two schedulers at once and by the reconciliation; not demonstrated at scale (SL-33)              |
| The user sees what needs attention and reads the results                           | Demonstrated by the dashboard read model and an end-to-end journey on the development stack with seeded runs                            |
| A lost connection is noticed, notified and recoverable                             | Demonstrated by tests for expiry, notification, disconnect and reauthorization; revocation at GitHub is tested against a fake transport |
| Chat answers about the agent and never writes                                      | Demonstrated by tests; answers of a real reasoning service and reads from apps are not built                                            |
| End-to-end journeys                                                                | Playwright journeys cover the slices built so far on the development stack (BD-31)                                                      |

Open items:

- The screens are not browser-checked beyond the journeys.
- Chat does not read from apps and does not stream (BD-33).
- Every reasoning-service path is tested with a scripted service only.

## G13 view and click-through (increments 1 to 5, as built)

Every screen was viewed at 390 and 1440 pixels wide, in light and dark, in each state the development stack reaches (demo sign-in, a throwaway Chromium session, 164 captures), with the console and network read on every page. The reasoning-service states (clarifying, generating, draft ready, failed) were shown with the creation answers intercepted in the browser; the real service answer is a 503 state and was viewed as that. The experience design holds wireframes only, so each screen was read against its wireframe and its listed states.

Increment 1 (sign-in, privacy, navigation, the no-op run): the sign-in page with each failure reason, the signed-out guard, the demo sign-in and the empty dashboard match SRF-1; no differences beyond BD-47.

Increment 2 (agents, creation, runs, results): the agents list, agent screen with its schedule picker in each kind, validation errors, pause and resume, delete confirmation, creation and draft review, the run screen failed, completed, running and cancelled, and the runs list. Differences fixed: the runs list and run header did not name the agent or who started the run; the agent screen had no recent runs, printed version times as raw ISO text and showed skill ids with underscores; the event times followed the browser zone while the header used UTC; the agents list ran concurrent queries on one connection (a pg deprecation warning in the console). Differences decided: BD-47.

Increment 3 (scheduling, connections, dashboard, chat, notifications): the dashboard filled and empty, notifications, the apps list with a connection and its disconnect confirmation, chat with a thread and with no service, the account page with its delete confirmation. No further differences. An expired connection of an app that is not configured shows Not available and Disconnect without the expired status; this combination does not occur with a configured app.

Increment 4 (limits, suspension, deletion, operator console, privacy): the plan usage on the account page, the operator sign-in and the console with a lookup, the privacy and terms page. No differences beyond BD-47.

Increment 5, as built (retention, demo expiry, adapters, accessibility, browser matrix): nothing has a screen apart from the privacy page and the accessibility fixes of BD-45.

Not viewed: the answers of a real reasoning service (creation, chat streaming, run results with sections), the GitHub, Slack and Notion authorization flows and the provider sign-in, which need keys the development stack does not have.

Reviewed against: 7c46060

G13 against the previews: the rendered previews of every surface and state (`docs/experience-design/previews`) were compared with the screens at both widths and themes. Differences fixed: the agents list lacked the schedule summary and last run; the apps page did not name the agents that use each app; the chat screen did not name its agent; the notifications empty state and the creation example line differed from the preview copy. Differences decided: BD-47 and BD-48. The states that need a reasoning service or provider keys are viewed only through the previews and the intercepted captures.

Demo walk: every journey that works without keys (demo sign-in, privacy notice, dashboard, agents, an edit saved as a new version, runs and results, a failed run, notifications, apps, chat, account) was walked in Chromium at 1440 by 900 on a seeded workspace (three agents with believable names, completed, failed and running runs, one notification) and recorded as the demo in `docs/images`. The console stayed clean and no request failed. The walk found one defect, fixed: the briefing said "1 run are running". Creation from a description and the provider flows were not walked, for want of keys.
