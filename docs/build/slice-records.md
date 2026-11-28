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
- Deviations: the sign-up pause and the 24-hour deletion belong to SL-28 and SL-48 (BD-25).
- Change requests: none.
- Not verified: the per-address limit behind a real proxy; the demo in a browser.

## SL-49 Templates (CP-18)

- Status: done.
- Evidence: for each of the four templates a session with its prompt and a draft on sample apps, then a saved agent run to a result in its output format.
- Deviations: Channel digest replaces Repository watch (BD-26).
- Change requests: none.
- Not verified: that a real model produces the reference drafts.
