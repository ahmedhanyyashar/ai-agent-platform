# Increment reviews

## Increment 1: skeleton and foundations

Slices SL-1, SL-3, SL-4 and SL-2 (the provider-free part), built as checkpoints CP-1 to CP-5. The tag `inc-1` closes CP-5.

| Criterion                                                    | State                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A no-op run crosses every unit and shows live in the browser | Demonstrated by an integration test across the web routes, the worker, the gateway and the store |
| It shows on staging                                          | Not demonstrated: the staging checkpoint (CP-39) waits for the hosting provider (SP-11)          |
| Isolation tests exist and fail when a policy is removed      | Generated two-account tests over every table                                                     |
| Telemetry is in place                                        | Correlation ids, redacted structured logs and metrics, with tests                                |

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
