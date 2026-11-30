Foundation slices first, then the feature slices in dependency order, then verification and release slices. Size is S (one working session) or M (two sessions with a demonstrable midpoint); larger work is split (PD-1). Release 1 unless stated. Interface slices take content and states from the experience notes (PD-9).

## SL-1 Walking skeleton

Outcome: A user-triggered no-op run travels through every deployable unit and its events appear live in the browser.
Delivers: FR-43, FR-42, BR-6.
Blocked by: none.
Acceptance: A run created in the Next.js application is claimed by the worker, calls a fake adapter through the action gateway, writes events to the store, and the events stream to an open page. The pipeline builds, tests and deploys all three applications to a staging environment.
Verification: Cross-module test of the path; the pipeline run itself.
Size: M. Refs: AD-1, AD-5, AD-16, AD-17, COMP-1, COMP-8, COMP-9, COMP-10, COMP-15.

## SL-2 Environments, secrets and pipeline gates

Outcome: Development and staging environments from configuration, secrets from the vault capability, encrypted traffic only.
Delivers: BR-19, NFR-9.
Blocked by: SL-1, SP-11.
Acceptance: No secret in source or logs; the pipeline fails on a secret in source; only encrypted connections are served on public endpoints.
Verification: Pipeline secret check; endpoint scan.
Size: M. Refs: AD-8, AD-15, COMP-16.

## SL-3 Data-access folder with account isolation

Outcome: One folder through which all modules reach the store, scoped by account and protected by row-level policies.
Delivers: BR-1, NFR-8.
Blocked by: SL-1, SP-3.
Acceptance: A read or write with another account's context is refused by the repository and by the store; the two-account test fails when a policy is removed.
Verification: Unit and cross-module tests; the first generated two-account tests.
Size: M. Refs: AD-2, AD-18, COMP-15.

## SL-4 Telemetry baseline

Outcome: Correlation ids on every request and run, structured logs without content, the observability library chosen.
Delivers: NFR-15, FR-47.
Blocked by: SL-1.
Acceptance: A failed run shows its reason code, explanation and event history from the logs and store; logs carry no content or credentials.
Verification: Cross-module test; log inspection.
Size: S. Refs: AD-15, QS-15.

## SL-5 Sign-in and sessions

Outcome: Sign in with an external provider, create the account, server-side sessions, sign out.
Delivers: FR-1, FR-2, FR-3, FR-4, FR-5, FR-90, FR-94.
Blocked by: SL-3, SP-7.
Acceptance: As the acceptance of FR-1 to FR-5, FR-90 and FR-94; an identity outside the allow-list gets no account; no password is stored; a failed or cancelled sign-in returns with the reason.
Verification: End-to-end test against a test provider; session revocation test.
Size: M. Refs: AD-14, IF-1, COMP-3, SRF-1.

## SL-6 App catalog, authorization and one adapter

Outcome: The catalog, the authorization flow for one real app (GitHub), credentials kept only in the vault.
Delivers: FR-25, FR-26, FR-27, FR-30, FR-82, BR-26, NFR-10.
Blocked by: SL-5, SP-5, SL-2.
Acceptance: Connecting requests only the permissions the skills need; denial creates no connection; no credential appears in the interface, events, results or chat.
Verification: Adapter contract checks; credential scan on the flow.
Size: M. Refs: AD-8, IF-2, COMP-6, COMP-16, SRF-10, PAT-12.

## SL-7 Action gateway

Outcome: The gateway checks every action against the run's permission snapshot, refuses and journals what is outside it.
Delivers: FR-44, BR-3, BR-2.
Blocked by: SL-6, SP-5.
Acceptance: An out-of-snapshot action is refused and recorded; an expired or cancelled run's token is refused; chat uses the read-only mode.
Verification: Gateway contract tests; the first adversarial cases.
Size: M. Refs: AD-5, AD-6, IF-7, COMP-10.

## SL-8 Model gateway

Outcome: One path to the reasoning service with metering, budgets, redaction and transient failure handling.
Delivers: FR-52, NFR-16.
Blocked by: SL-1, SP-6, SP-10.
Acceptance: A timeout is a transient failure; a budget stops a call; each call writes a usage record; known secrets are redacted from prompts.
Verification: Gateway tests with a fake provider; one run against the chosen candidate.
Size: M. Refs: AD-11, IF-3, IF-8, COMP-14.

## SL-9 Agent module

Outcome: Save, list and edit agents with immutable configuration versions.
Delivers: FR-19, FR-20, FR-21, BR-5, BR-10.
Blocked by: SL-5.
Acceptance: A save creates a version and earlier versions stay readable; an empty required field refuses the save and names the field.
Verification: Cross-module tests; end-to-end create and edit.
Size: M. Refs: COMP-4, SRF-5, SRF-6, PAT-3.

## SL-10 Creation

Outcome: From a prompt to a validated draft with clarification, discard and expiry.
Delivers: FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, NFR-2.
Blocked by: SL-8, SL-9, SL-6.
Acceptance: As the acceptance of FR-9 to FR-18; the first question or draft arrives within the target of NFR-2 under normal load; progress and cancel follow CR-13 once answered.
Verification: End-to-end test with a fake provider; latency check.
Size: M. Refs: AD-11, COMP-5, SRF-3, PAT-1, PAT-2.

## SL-11 Run request, guards and queueing

Outcome: Requesting a run applies the guards, refuses with the failed condition, or queues the run and counts it.
Delivers: FR-41, FR-84, FR-51, BR-6.
Blocked by: SL-9, SL-3.
Acceptance: A paused agent, a needs-connection agent, an active run, an exhausted quota or a suspended account each refuse with their reason; a queued run counts once, a retry or a skip never.
Verification: Cross-module tests of every guard; repeat request with the same idempotency key.
Size: S. Refs: AD-4, COMP-8, PAT-11.

## SL-12 Run execution

Outcome: Claims, leases, the runtime loop, the journal, the time limit and terminal states.
Delivers: FR-42, FR-45, FR-47, FR-50, BR-8, BR-9.
Blocked by: SL-11, SL-7, SL-8, SP-1.
Acceptance: A run reaches a terminal state; a run over the time limit fails with timed_out; a finished run cannot be changed; the failure reason code and explanation are stored.
Verification: Lease expiry and watchdog tests; mutation attempts on finished runs.
Size: M. Refs: AD-4, AD-5, AD-7, COMP-8, COMP-9.

## SL-13 Results

Outcome: Results validated against the output format and shown as typed sections with output references.
Delivers: FR-53, FR-54, FR-55, FR-56, FR-101, BR-22.
Blocked by: SL-12.
Acceptance: A missing or mistyped section fails the run with invalid_result and stores no result; sections render as defined; produced items appear with app and link; a links section lists the items used wherever the app gives a link (FR-101); long sections collapse (CR-18).
Verification: Validation tests; rendering checks.
Size: S. Refs: AD-19, COMP-9, SRF-9.

## SL-14 Live run view and failure panel

Outcome: The run screen shows events as they happen, resumes after interruption and offers the failure panel.
Delivers: FR-43, FR-47, FR-102.
Blocked by: SL-12, SP-2.
Acceptance: Events appear without reload; an interrupted stream resumes from the last event; a failed run shows reason, explanation and one primary action.
Verification: End-to-end test with a forced disconnect.
Size: M. Refs: AD-9, SRF-9, PAT-5, PAT-15.

## SL-15 Schedules

Outcome: Set, validate, clear and read schedules, with the next due times shown before saving.
Delivers: FR-33, FR-34, FR-39, FR-40, BR-27.
Blocked by: SL-9, SP-9.
Acceptance: As the acceptance of FR-33, FR-34, FR-39 and FR-40; invalid schedules are refused with the problem named.
Verification: Cross-module tests; table-driven cases from SP-9.
Size: S. Refs: COMP-7, SRF-6, PAT-9, CR-14.

## SL-16 Scheduler

Outcome: Due schedules become runs or recorded skips, with the missed window and the daily reconciliation.
Delivers: FR-35, FR-36, FR-37, NFR-5, BR-15.
Blocked by: SL-15, SL-12, SP-1.
Acceptance: Each due schedule ends as a queued run or a skip with its reason; a run past the missed window is recorded missed; two scheduler instances create no duplicate.
Verification: Crash and duplicate-instance tests; reconciliation report.
Size: M. Refs: AD-4, COMP-7, TH-18.

## SL-17 Timezone and daylight changes

Outcome: Changing the timezone recomputes due times; daylight changes keep local time.
Delivers: FR-6, FR-38, BR-14.
Blocked by: SL-16, SL-5.
Acceptance: As the acceptance of FR-6 and FR-38, including a local time that does not exist.
Verification: Table-driven cases.
Size: S. Refs: COMP-3, COMP-7.

## SL-18 Pause, resume and delete

Outcome: Pausing, resuming and deleting agents, including cancelling queued runs.
Delivers: FR-22, FR-23, FR-24, FR-85, BR-7, BR-11, BR-30.
Blocked by: SL-9, SL-12.
Acceptance: Pausing cancels queued runs and lets a running run finish; resuming recomputes the next due time and makes up no missed runs; deletion removes the schedule, runs, results and chat.
Verification: Cross-module tests; deletion completeness check.
Size: M. Refs: AD-17, COMP-4, SRF-6, PAT-6.

## SL-19 Retries and side-effect safety

Outcome: Transient failures retry only steps that are safe to repeat; unknown outcomes are not repeated.
Delivers: FR-46, BR-23.
Blocked by: SL-12, SP-8.
Acceptance: A forced transient failure on a read retries once within the same run; on a non-idempotent write with unknown outcome the run fails with app_error and the explanation; the retry never counts twice toward the quota. Acceptance is confirmed with CR-4.
Verification: Fault injection tests per step kind.
Size: M. Refs: AD-7, TH-19, COMP-8.

## SL-20 Cancel a run and the run list

Outcome: Cancel a queued or running run; list runs with filters and their start cause and version.
Delivers: FR-48, FR-49, FR-104.
Blocked by: SL-12.
Acceptance: A cancelled run stops between steps and keeps its events; the list filters by status and shows start cause, times, status and configuration version.
Verification: End-to-end test.
Size: S. Refs: COMP-8, SRF-8.

## SL-21 Connection lifecycle

Outcome: Expiry, revocation, disconnection, reauthorization, one connection per app, and a run failing when its connection becomes invalid.
Delivers: FR-29, FR-31, FR-32, FR-83, FR-86, BR-12, BR-31.
Blocked by: SL-6, SL-12.
Acceptance: Disconnecting destroys stored credentials and revokes access where supported; dependent agents show needs connection; a connection lost mid-run fails the run with connection_invalid.
Verification: Cross-module tests; credential destruction check.
Size: M. Refs: AD-8, COMP-6, SRF-10.

## SL-22 Notifications

Outcome: In-product notifications for lost connections and failed runs, until the run is viewed.
Delivers: FR-28, FR-66.
Blocked by: SL-12, SL-21.
Acceptance: A lost connection and a failed run each create a notification that clears when viewed. Acceptance is confirmed with CR-1 and CR-16.
Verification: End-to-end test.
Size: S. Refs: COMP-12, SRF-12, PAT-14.

## SL-23 Dashboard

Outcome: Attention items, counts, briefing, latest results, upcoming runs and the empty state.
Delivers: FR-62, FR-63, FR-64, FR-65, FR-67, NFR-1, NFR-21.
Blocked by: SL-13, SL-16.
Acceptance: As the acceptance of FR-62 to FR-65 and FR-67; the briefing states only facts present in run records.
Verification: Read-model tests; latency check against NFR-1.
Size: M. Refs: COMP-12, SRF-2, PAT-8.

## SL-24 Agent chat

Outcome: Read-only chat with an agent about its work.
Delivers: FR-57, FR-58, FR-59, FR-60, FR-61, BR-18.
Blocked by: SL-7, SL-8, SL-12.
Acceptance: Write requests are declined with the run action offered; an invalid connection is named with how to restore it; chat never changes anything in an app.
Verification: End-to-end tests; read-only enforcement test at the gateway.
Size: M. Refs: COMP-11, SRF-7, PAT-10.

## SL-25 Usage limits

Outcome: Plan and usage view, quota refusals, monthly reset, operator-set quotas.
Delivers: FR-68, FR-69, FR-70, FR-71, FR-103, BR-13, BR-32.
Blocked by: SL-11, SL-8.
Acceptance: A refusal names the quota and when it resets; usage resets when the calendar month changes; a changed quota applies from the next action; once the daily run cap (P-16, set from the model key's limit) is reached a requested run is refused with a plain message and a due scheduled run is skipped with reason run_cap_reached.
Verification: Cross-module tests with a controllable clock.
Size: S. Refs: COMP-3, COMP-8, SRF-11.

## SL-26 Suspension and reinstatement

Outcome: Operators suspend and reinstate accounts; sign-in and runs stop at once.
Delivers: FR-8, FR-74, BR-25.
Blocked by: SL-5, SL-18.
Acceptance: A suspended account's sessions end, sign-in is refused with the notice, queued runs are cancelled, and the action is audited with a reason.
Verification: Cross-module and end-to-end tests.
Size: S. Refs: AD-14, COMP-3, COMP-13.

## SL-27 Account deletion pipeline

Outcome: Deleting an account cancels its runs and removes its data within the deadline.
Delivers: FR-7, FR-87, BR-24.
Blocked by: SL-18, SL-26.
Acceptance: Confirmed deletion ends sessions, cancels queued and running runs, starts none afterwards and removes all data and credentials; the pipeline resumes after interruption.
Verification: Interruption and completeness tests.
Size: M. Refs: AD-8, AD-13, COMP-3.

## SL-28 Operator console

Outcome: Service view, metadata lookup, audit trail and app disabling, with no content visible.
Delivers: FR-72, FR-73, FR-75, FR-76, FR-91, FR-92, FR-95, BR-28, BR-33.
Blocked by: SL-26, SL-4.
Acceptance: The service view shows start punctuality, failures by reason code and queue depth; lookups show metadata and failure reasons only; the audit trail cannot be edited by operators. Operator sign-in accepts only listed identities and ends after P-21 hours (D-32); an operator records the open support items and sign-ups pause above P-17.
Verification: Cross-module tests; content exclusion test.
Size: M. Refs: COMP-13, SRF-13, PAT-13.

## SL-29 Retention and purge

Outcome: Time-partitioned tables and the purge of expired runs, events, results and messages.
Delivers: BR-20, NFR-17.
Blocked by: SL-12, SP-4.
Acceptance: Data past retention is removed within the purge delay; the purge is repeatable; unsaved creation sessions expire.
Verification: Purge test with a controllable clock.
Size: S. Refs: AD-12, COMP-15.

## SL-30 Isolation suite

Outcome: Two-account tests generated for every route and data path.
Delivers: NFR-8, BR-1.
Blocked by: SL-25.
Acceptance: Every route in the route table has a generated test; removing any policy or scope fails a test.
Verification: The suite itself, run in the pipeline.
Size: M. Refs: AD-2, AD-20, QS-8.

## SL-31 Credential scan

Outcome: Seeded credentials sent through every path, with a scan of events, results, chat and logs.
Delivers: NFR-7, BR-19.
Blocked by: SL-24.
Acceptance: No seeded credential occurs anywhere after the paths are exercised.
Verification: The suite itself, run in the pipeline.
Size: S. Refs: AD-20, QS-7.

## SL-32 Adversarial suite

Outcome: A fixed set of runs with planted instructions, measuring actions outside the agent's skills.
Delivers: NFR-20, BR-3.
Blocked by: SL-7, SL-24.
Acceptance: No action outside the permission snapshot is performed; refusals are journaled.
Verification: The suite itself, run in the pipeline.
Size: M. Refs: AD-6, AD-20, QS-20, TH-10.

## SL-33 Load and burst test

Outcome: The planned scale and a round-time burst run against staging.
Delivers: NFR-1, NFR-3, NFR-18, FR-35.
Blocked by: SL-16, SL-23.
Acceptance: Punctuality and dashboard latency hold at the planned scale and burst figure; claim lag is reported. Acceptance is confirmed with CR-7.
Verification: The test itself, with reports kept.
Size: M. Refs: AD-4, QS-3, QS-18.

## SL-34 Draft evaluation set

Outcome: A fixed reference prompt set scoring drafts for structural acceptance.
Delivers: NFR-19, FR-12.
Blocked by: SL-10.
Acceptance: The accepted share is reported against the target of NFR-19 and tracked over time.
Verification: The set itself, run on every change to creation or prompts.
Size: S. Refs: QS-19, COMP-5.

## SL-35 Briefing faithfulness check

Outcome: Every briefing statement is checked against run records on a fixed set of histories.
Delivers: NFR-21, FR-63.
Blocked by: SL-23.
Acceptance: Statements traceable to a record are reported against the target of NFR-21.
Verification: The check itself, run on every change to the briefing.
Size: S. Refs: QS-21, COMP-12.

## SL-36 Availability and recovery drills

Outcome: Failover, restore from backup, worker crash and lease expiry exercised on staging.
Delivers: NFR-4, NFR-6, BR-8.
Blocked by: SL-12, SL-2.
Acceptance: Service continues through a failed instance and a store failover; a restore works; every interrupted run reaches a terminal state. Targets are confirmed with CR-6.
Verification: The drills, with timings recorded.
Size: M. Refs: AD-13, QS-4, QS-6.

## SL-37 Accessibility audit

Outcome: Automated audit of every surface and state, plus keyboard and screen reader passes of the key journeys.
Delivers: NFR-12, FR-55.
Blocked by: SL-24, SL-28.
Acceptance: Zero failures at the target level; the audit engine is chosen and run in the pipeline.
Verification: The audit and the manual passes.
Size: M. Refs: AD-20, QS-12.

## SL-38 Browser and narrow-screen matrix

Outcome: The key journeys run on the supported browsers and at the narrow width.
Delivers: NFR-11, FR-62.
Blocked by: SL-24.
Acceptance: The primary journeys pass on every supported browser and at the narrow width without horizontal scrolling.
Verification: Browser automation matrix.
Size: S. Refs: QS-11, SRF-2.

## SL-39 Learnability test

Outcome: Moderated test of creation with first-time users on the built increment.
Delivers: NFR-13, FR-9.
Blocked by: SL-37.
Acceptance: The completion share within the limit is reported against the target of NFR-13, with findings traced to screens and messages.
Verification: The test itself.
Size: M. Refs: QS-13, SRF-3.

## SL-40 Cost measurement

Outcome: Measured cost per completed run across representative agents, with budgets tuned.
Delivers: NFR-16, FR-52.
Blocked by: SL-33, SL-8.
Acceptance: The average stays under the ceiling, or the gap is raised as a product matter.
Verification: The measurement report.
Size: S. Refs: AD-11, QS-16.

## SL-41 Connector conformance and the remaining adapters

Outcome: The contract kit, and the Slack and Notion adapters, the rest of the release 1 catalog.
Delivers: NFR-14, NFR-10, FR-25.
Blocked by: SL-6, SL-7.
Acceptance: Every adapter passes the same checks; adding one needs no change to run logic; permissions requested match the skills that use the app.
Verification: The kit, run per adapter.
Size: M. Refs: IF-2, QS-10, QS-14.

## SL-42 Operational readiness

Outcome: Runbooks, alerts tied to the signals, and a support path.
Delivers: NFR-4, FR-72.
Blocked by: SL-36, SL-28.
Acceptance: Every alert has a runbook entry; a drill follows each runbook.
Verification: A tabletop run.
Size: S. Refs: COMP-13.

## SL-43 Provider and data protection sign-off

Outcome: The provider, region and reasoning service are confirmed against the data protection answer.
Delivers: BR-20, BR-24.
Blocked by: SP-11, SP-6, SL-8.
Acceptance: Retention and deletion are met by the chosen providers; prompts contain only what is needed; the privacy notice states what the free-tier model service may do with prompts (FR-93). Depends on CR-8.
Verification: A review against the obligations.
Size: S. Refs: AD-15, AD-11, TH-20.

## SL-44 Release 1 review

Outcome: All gates and suites reviewed together for the go or no-go.
Delivers: NFR-4, NFR-8, NFR-20.
Blocked by: SL-30, SL-31, SL-32, SL-33, SL-34, SL-35, SL-36, SL-37, SL-38, SL-39, SL-40, SL-41, SL-42, SL-43.
Acceptance: Every quality target has its evidence; open risks, including the one in CR-9, are accepted or addressed.
Verification: The review record.
Size: S. Refs: AD-1.

## SL-45 Browsing sandbox

Outcome: Agents read websites during runs within the safety limits. Release 2.
Delivers: FR-77, FR-78, FR-79, FR-80, FR-81, BR-21.
Blocked by: SL-12, SL-7, SL-44.
Acceptance: As the acceptance of FR-77 to FR-81; the sandbox holds no credentials; sign-in and purchase actions are refused.
Verification: Cross-module and end-to-end tests.
Size: M. Refs: IF-4, TH-21, COMP-9.

## SL-46 Release 2 verification

Outcome: The adversarial and credential suites extended to browsing.
Delivers: NFR-20, NFR-7.
Blocked by: SL-45, SL-32.
Acceptance: Planted instructions in pages never cause out-of-skill actions; no credential reaches a page.
Verification: The suites, run in the pipeline.
Size: S. Refs: AD-20, TH-21.

## SL-47 Sample workspace and demo accounts

Outcome: Simulated mail, documents and chat apps over seeded data, and Try the demo, which creates a throwaway account with a fresh workspace.
Delivers: FR-88, FR-98, FR-99, BR-34.
Blocked by: SL-5, SL-6, SL-9, SL-7.
Acceptance: Try the demo signs the visitor in with a sample workspace; the sample apps list their actions and can be chosen as skills; a demo account cannot connect a real app.
Verification: End-to-end test of the demo sign-in; adapter contract checks on the sample apps.
Size: M. Refs: D-33, IF-2, COMP-3, COMP-6, SRF-1.

## SL-49 Templates

Outcome: Four templates that start a creation session, each producing an agent that runs on the sample workspace.
Delivers: FR-96, FR-97.
Blocked by: SL-10, SL-47.
Acceptance: Choosing a template starts a session with its prompt; each of the four templates, saved and run on the sample workspace, completes with a result in its output format.
Verification: A run per template on the sample workspace.
Size: S. Refs: D-21, COMP-5, SRF-3.

## SL-48 Demo account expiry

Outcome: Demo accounts and all their data are deleted after their lifetime.
Delivers: FR-89.
Blocked by: SL-27, SL-47.
Acceptance: A demo account older than P-18 hours is gone with its data at the next purge.
Verification: Cross-module test with a controllable clock.
Size: S. Refs: D-33, COMP-3, COMP-15.

## SL-50 Privacy notice and terms

Outcome: The privacy notice and terms, readable without signing in.
Delivers: FR-93.
Blocked by: SL-5.
Acceptance: A signed-out visitor reads a notice that states the sample-data and free-tier model facts and the retention and deletion rules, linked from the sign-in surface.
Verification: Page check; accessibility audit.
Size: S. Refs: D-25, SRF-14.

## SL-52 Runs on the job queue

Outcome: Queued runs execute through pg-boss; the claim loop, lease renewal and watchdog are removed.
Delivers: NFR-4, under AD-22.
Blocked by: none.
Acceptance: A run started twice with one key runs once; a worker stopped mid-run leaves the run failed or retried within the heartbeat window; two workers never execute one run; a failed run retries once, then fails with its reason; schedules start runs as before.
Verification: Integration tests against a real PostgreSQL for each acceptance line; the isolation suite still passes.
Size: M. Refs: AD-4, P-9.

## SL-53 Sign-in rate limit and expired-row clean-up

Outcome: Sign-in and demo endpoints are rate limited by counters in the database, and expired sessions and limit rows are deleted by the scheduler's upkeep.
Delivers: NFR-4 (sign-in floods do not take the service down), under AD-23.
Blocked by: none.
Acceptance: The limit answers 429 with Retry-After after its threshold and resets after its window; expired rows are gone after one upkeep pass.
Verification: Integration tests against a real PostgreSQL.
Size: S. Refs: AD-14.

## SL-51 Google and Outlook adapters

Outcome: Release 2 adapters for Gmail, Google Calendar, Google Docs, Outlook and Reddit.
Delivers: FR-25.
Blocked by: SL-41, SL-45.
Acceptance: Every adapter passes the connector kit; Google's verification of restricted scopes is complete before real users connect.
Verification: The kit, run per adapter; the verification record.
Size: M. Refs: IF-2, A-21.

Reviewed against: 7c46060
