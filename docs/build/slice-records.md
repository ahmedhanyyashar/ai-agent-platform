# Slice records

One record per built slice: status, evidence, deviations from the plan, change requests raised and what was not verified. Checkpoints are those of the [blueprint](blueprint.md).

## SL-1 Walking skeleton (CP-1, CP-2)

- Status: done.
- Evidence: an integration test runs a requested no-op run through the web routes, the worker claim loop, the gateway, the store and the live stream, including resume after the last event; the gateway bundle test shows it imports no web code.
- Deviations: the fake adapter lives in the gateway (BD-1); one configuration layer per application (BD-2).
- Change requests: none.
- Not verified: the run on a deployed staging environment.

## SL-2 Environments, secrets and pipeline gates (CP-5; staging in CP-39)

- Status: the provider-free part is done; the provider adapter, infrastructure and staging deployment are not built.
- Evidence: vault tests (access only through the gateway identity, destruction of keys), run token tests, environment files loaded through the configuration, the secret scan and endpoint scan gates.
- Deviations: the staging part is a later checkpoint because the hosting provider is open (BD-10).
- Change requests: none.
- Not verified: any deployment; the provider vault adapter.

## SL-3 Isolation in the data layer (CP-3)

- Status: done.
- Evidence: two-account tests generated from the tables of the store, covering reads, writes and unset contexts; row policies in a journaled migration.
- Deviations: policies are a hand-written migration (BD-7).
- Change requests: none.
- Not verified: behaviour under a database user that is not the migration owner in production.

## SL-4 Telemetry baseline (CP-4)

- Status: done.
- Evidence: redaction and correlation tests; a failed run shows its reason, explanation and events; logs hold no canary credential or content.
- Deviations: none beyond BD-8.
- Change requests: none.
- Not verified: export to a real telemetry endpoint.

## SL-5 Sign-in and sessions (CP-6)

- Status: done.
- Evidence: integration tests with a fake identity provider: allow-list, no account for an unlisted identity, timezone, sign-out, idle and absolute expiry, revocation; no password column.
- Deviations: the allow-list is configuration (BD-11).
- Change requests: none.
- Not verified: a sign-in against a real provider; browser flow and cookie behaviour.

## SL-6 App catalog, authorization and one adapter (CP-8)

- Status: done.
- Evidence: scopes derived from actions for every catalog app, a denial creates no connection, a vault failure creates none, the credential appears nowhere but the vault.
- Deviations: GitHub reading and writing work on public repositories only (BD-14).
- Change requests: none.
- Not verified: authorization against real GitHub.

## SL-7 Action gateway (CP-9, CP-16)

- Status: done.
- Evidence: token, snapshot, mode and worker-credential tests; refusals journaled; adapter perform with the credential read through the gateway identity; error mapping; conformance checks.
- Deviations: the token request is authenticated by a worker credential held in the vault (BD-15); adapters are linked from the modules into the gateway (BD-24).
- Change requests: none.
- Not verified: a call to real GitHub; idempotency of write actions (SL-19).

## SL-8 Model gateway (CP-10)

- Status: done with a scripted provider.
- Evidence: transient failures retried, budgets stop calls, prompts redacted, one usage record per attempt.
- Deviations: no real provider (BD-16); token budgets are parameters P-22 and P-23.
- Change requests: none.
- Not verified: any real reasoning service, its limits and its cost.

## SL-9 Agent module (CP-7)

- Status: done.
- Evidence: a save adds a version and earlier versions stay readable, empty required fields name themselves, another account's agent is refused.
- Deviations: versions are append-only rows (BD-12).
- Change requests: none.
- Not verified: pause, resume and delete (SL-18).

## SL-10 Creation (CP-11)

- Status: done with a scripted provider.
- Evidence: route-level tests of clarification, the limit, draft validation, failure and retry, the agents quota, expiry and save; component tests of the form.
- Deviations: sessions in the store with model-driven clarification (BD-17); the agent screens are built here (BD-13); no step back to an earlier answer.
- Change requests: none.
- Not verified: draft quality with a real model; the screens in a browser.

## SL-11 Run request, guards and queueing (CP-12)

- Status: done.
- Evidence: each guard, the monthly quota, the daily cap when set, concurrent requests, request keys.
- Deviations: usage is derived from runs (BD-19); the daily cap (P-16) is unset until the model key's limit is known.
- Change requests: none.
- Not verified: suspension (the column exists; SL-26 sets it).

## SL-12 Run execution (CP-13)

- Status: done.
- Evidence: the model loop, the time limit, the watchdog, finality of runs, events and results by trigger.
- Deviations: finality by database trigger (BD-20); a worker crash fails the run with service_error until retries exist (SL-19).
- Change requests: none.
- Not verified: behaviour with a real worker crash and restart.

## SL-13 Results (CP-14)

- Status: done.
- Evidence: validation tests, a stored result that cannot change, invalid output fails the run with nothing stored, rendering of typed sections.
- Deviations: the output format is `Name: type` lines (BD-22).
- Change requests: none.
- Not verified: FR-101 and FR-102 with adapters that return links; the page in a browser.

## SL-14 Live run view and failure panel (CP-15)

- Status: done.
- Evidence: component tests with a driven stream: live events, interruption notice, resume without duplicates, failure panel actions, auto-scroll control.
- Deviations: no start cause on the run yet (BD-23).
- Change requests: none.
- Not verified: a forced disconnect in a real browser.

## SL-47 Sample workspace and demo accounts (CP-17)

- Status: done.
- Evidence: Try the demo, sample apps in every catalog, a demo account cannot connect a real app, a sample-app agent runs to a result, sign-in rate limit and live demo cap.
- Deviations: the sign-up pause belongs to SL-28 (BD-25).
- Change requests: none.
- Not verified: the per-address limit behind a real proxy; the demo in a browser.

## SL-49 Templates (CP-18)

- Status: done.
- Evidence: for each of the four templates a session with its prompt and a draft on sample apps, then a saved agent run to a result in its output format.
- Deviations: Channel digest replaces Repository watch (BD-26).
- Change requests: none.
- Not verified: that a real model produces the reference drafts.

## SL-15 Schedules (CP-19)

- Status: done.
- Evidence: schedule validation and evaluation tables, the set, clear and preview routes, the schedule picker component tests.
- Deviations: schedules are structured and stored in the configuration version (BD-27).
- Change requests: none.
- Not verified: the picker in a browser beyond the e2e journeys that do not touch it.

## SL-16 Scheduler (CP-20)

- Status: done.
- Evidence: integration tests for a due run, a skip with each reason, the missed window, two schedulers at once and the reconciliation that names a missing run.
- Deviations: the cursor and the one-run-per-due-time index replace a separate lease (BD-28); the reconciliation compares against the current schedule only.
- Change requests: none.
- Not verified: punctuality at the planned scale (SL-33).

## SL-17 Timezone and daylight changes (CP-21)

- Status: done.
- Evidence: table cases for the autumn day with the time twice and the spring day without it; an integration test that a timezone change saves schedule versions in the new zone.
- Deviations: none.
- Change requests: none.
- Not verified: none.

## SL-18 Pause, resume and delete (CP-22)

- Status: done.
- Evidence: integration tests for cancelling queued runs on pause with a running run left alone, resume making up nothing, and deletion removing every row of the agent; component tests and an end-to-end journey for the controls.
- Deviations: deleting an agent removes a run in progress with it.
- Change requests: none.
- Not verified: none.

## SL-19 Retries and side-effect safety (CP-23)

- Status: done.
- Evidence: gateway classification tests per action kind and runtime tests for one retry and a second failure.
- Deviations: the gateway classifies, the runtime repeats (BD-29); no adapter declares a write idempotent yet.
- Change requests: none.
- Not verified: a real transient failure of an app.

## SL-20 Cancel a run and the run list (CP-24)

- Status: done.
- Evidence: integration tests for cancelling a running run with its events kept, filters, start cause and grouped skips; component tests; end-to-end journeys.
- Deviations: none.
- Change requests: none.
- Not verified: none.

## SL-21 Connection lifecycle (CP-25)

- Status: done.
- Evidence: disconnect destroys the credential and flags dependent agents, a rejected credential expires the connection, reauthorization restores it, revocation at the app is requested through the gateway; end-to-end journey for disconnect.
- Deviations: the connection is deleted on disconnect (BD-30); revocation goes through the gateway for a connection marked disconnecting, reachable only on the private network (BD-32).
- Change requests: none.
- Not verified: revocation against a real GitHub OAuth app.

## SL-22 Notifications (CP-26)

- Status: done.
- Evidence: a failed run and a lost connection each notify and clear when viewed; the list route; an end-to-end journey.
- Deviations: none.
- Change requests: none.
- Not verified: unread state across tabs beyond reading it from the store.

## SL-23 Dashboard (CP-27)

- Status: done.
- Evidence: read-model tests for counts, limits, ordering, attention items and the briefing, each sentence mapped to run records; a latency check against NFR-1; an end-to-end journey.
- Deviations: none.
- Change requests: none.
- Not verified: latency at 1,000 concurrent users (SL-33).
- Suspected flaky test: the dashboard journey failed once in a full run of the journeys, with the failing step not captured, and passed alone and in four later full runs. The journey seeds runs by direct insert and reads the page with exact-text assertions (`Failed`, `Completed 1 | Failed 1`), so an extra element or a run created by another process at that moment would fail it; the cause is not found. If it fails again, keep the Playwright trace (`retain-on-failure`) of that run.

## SL-24 Agent chat (CP-28)

- Status: done, without reads from apps.
- Evidence: the thread is created once, a write request is declined with no model call and nothing in any app, the answer carries the configuration and the recorded failure of the latest run, an invalid connection is named, deletion removes the thread; the gateway refuses a write for a read-only run (SL-7 test); component tests and an end-to-end journey.
- Deviations: none; chat reads from apps through read-only runs of the worker (BD-33, BD-38) and answers stream (BD-39).
- Change requests: none.
- Not verified: answers of a real reasoning service.

## SL-52 Runs on the job queue

- Status: done.
- Evidence: integration tests against PostgreSQL 18 in `tests/integration/run-queue.integration.test.ts`: a run started twice with one key is one job and runs once; a worker process killed holding a run has it retried by another worker after the heartbeat window (about 14 s with a 10 s window); twelve runs over two workers each run exactly once; a run whose job throws runs twice, then fails with service_error through the dead-letter queue; a due schedule's run is executed through the queue. A dead run fails with timed_out past the time limit and service_error before it (`run-execution`). The isolation suite passes. pg-boss behaviour (heartbeat, retry with backoff, dead letter, singleton key, hard expiry) from SP-12.
- Deviations: none.
- Change requests: none.
- Not verified: the heartbeat and retry timings of the deployed queue (30 s heartbeat, 30 s backoff); the tests shorten them.

## SL-53 Sign-in rate limit and expired-row clean-up

- Status: done.
- Evidence: integration tests against PostgreSQL 18 in `tests/integration/sign-in-limit.integration.test.ts`: the sign-in start answers 429 with Retry-After and the reason `rate_limited` after P-26 requests, and the callback and Try the demo share the count; a request without a readable client address is not counted, by this limit or the demo's P-24 limit (`demo.integration.test.ts`); the limit resets after its P-27 window and counts each address apart; one upkeep pass removes revoked, idle and over-age sessions, expired operator sessions and limit rows past their window, and keeps the live ones. A production configuration without `TRUSTED_PROXY_HOPS` fails at start (`src/lib/config/config.test.ts`). The isolation suite passes, with `sign_in_limits` among the tables no account owns.
- Deviations: the demo's own limit (P-24 demo accounts per address an hour) stays beside the new counter.
- Change requests: none.
- Not verified: the limit behind the deployed proxy; the tests forward an address as one trusted hop.

Reviewed against: 7c46060
