Design decisions in the MADR minimal form: context, options, outcome, consequences. Technology facts used here are listed at the end with their verification status. All decisions are proposed.

## AD-1 Modular monolith with a separate worker and a separate action gateway

Status: proposed. Serves: NFR-4, NFR-7, NFR-8, NFR-14, A-14.

Context: One engineer with AI now, a team later. Planned scale (A-14) is modest in steady state. Credentials need a hard process boundary; everything else does not.

Options: (1) one service per capability; (2) a modular monolith for user-facing modules plus a worker process plus a gateway process; (3) one function per endpoint.

Outcome: option 2. Criteria: operational load for a small team, isolation where it matters, ability to split a module later.

Consequences: Good: few moving parts, in-process module calls, one deploy for the API. Bad: modules share a release cycle and a store. Revisit when one module needs independent scaling or a separate team.

## AD-2 Pooled tenancy with row-level isolation

Status: proposed. Serves: NFR-8, BR-1, BR-24, A-14.

Context: Isolation is the top driver. Many small accounts at planned scale.

Options: (1) one store per account; (2) one namespace per account; (3) shared tables with an account id, enforced twice.

Outcome: option 3. The repository layer scopes every call by account and the store enforces row-level policies keyed to a per-transaction account context. Two-account tests are generated from the route table.

Consequences: Good: cost and operations scale with data, not accounts. Bad: a bug in both layers would expose data, so the tests are mandatory release gates.

## AD-3 Relational transactional store as the primary store

Status: proposed. Serves: NFR-5, NFR-17, BR-6, BR-13.

Context: Run creation, quota counting, claims and uniqueness rules need multi-row transactions. Dashboard reads need flexible reads. Expiry needs time partitioning.

Options: (1) relational transactional store; (2) document store; (3) append-only log with derived views.

Outcome: option 1. Candidate: PostgreSQL at the latest stable major when the build starts. Today 18 is the latest general-availability major and 19 is planned for general availability within days, so pin 19 once it is available from the chosen provider and otherwise 18. The features needed are skip-locked row claims, row-level policies, time partitioning and partial uniqueness constraints.

Consequences: Good: one source of truth with strong guarantees; offered by many providers. Bad: write volume of events must be watched (AD-12).

## AD-4 Claims, leases and timers in the store; a non-blocking runtime

Status: superseded in part by AD-22. Serves: NFR-3, NFR-5, NFR-6, BR-6, BR-13, CR-7.

Context: Creating a run, counting the quota and advancing the schedule must be one atomic step, or runs are lost or duplicated.

Options: (1) a message broker plus a separate timer service; (2) a durable workflow engine; (3) store-backed claims with leases and uniqueness constraints.

Outcome: option 3 with batching and fair claims across accounts. The orchestrator talks to the queue through one interface.

Consequences: Good: the atomic step is a single transaction; no extra system to run. Bad: burst write load lands on the store. Revisit when claim lag stays above target despite batching, then move the queue behind the same interface.

## AD-5 The agent runtime holds no credentials; an action gateway does

Status: proposed. Serves: NFR-7, NFR-20, BR-3, BR-19.

Context: The runtime executes logic driven by model output that may follow planted instructions.

Options: (1) runtime holds credentials; (2) one container per run with short-lived credentials injected; (3) a separate gateway that alone reaches the vault and the apps.

Outcome: option 3. Criteria: smallest credential exposure, one place to enforce permissions and journal calls, new apps added without touching the runtime.

Consequences: Good: a compromised runtime cannot read credentials. Bad: an extra hop and a component whose availability gates all actions; it fails closed.

## AD-6 Permission snapshot and run token enforced at the gateway

Status: proposed. Serves: NFR-20, BR-3, BR-26, BR-10.

Context: Permissions must not depend on what the model says.

Options: (1) the runtime checks permissions; (2) the gateway checks against live configuration; (3) the gateway checks against a snapshot taken when the run starts, with a token bound to run, account and configuration version.

Outcome: option 3.

Consequences: Good: later edits cannot widen a running run; tokens expire with the lease. Bad: the snapshot must be stored and versioned with the catalog.

## AD-7 Retry only what is safe to repeat

Status: proposed. Serves: BR-23, FR-46, FR-48, D-28, CR-4.

Context: Retrying a step with a side effect can duplicate it, and apps rarely support undo.

Options: (1) restart the run on a transient failure; (2) retry every failed step; (3) retry steps that are safe to repeat and fail the run when a write on an app without idempotency has an unknown outcome.

Outcome: option 3. Adapters declare idempotency support. No compensation in release 1.

Consequences: Good: no silent duplicates. Bad: some transient failures fail the run where BR-23 might be read to retry; the intent of the rule is requested in CR-4.

## AD-8 Credentials in a secret vault with envelope encryption

Status: proposed. Serves: NFR-7, BR-19, BR-24, FR-29.

Context: Connection credentials are the most valuable data.

Options: (1) encrypted columns in the primary store with an application key; (2) a secret and key management capability with envelope encryption and per-connection keys, distinct access identities for the connection module and the gateway; (3) provider secret manager without envelope encryption.

Outcome: option 2.

Consequences: Good: disconnect or account deletion destroys keys and secrets; access is auditable. Bad: another dependency on the run path, mitigated by the gateway failing closed.

## AD-9 Live updates by server-sent events with the event sequence as cursor

Status: proposed. Serves: UX-7, FR-43, NFR-12.

Context: Run status and events appear without reloading. Updates flow one way.

Options: (1) polling only; (2) server-sent events; (3) bidirectional sockets.

Outcome: option 2, plus a read-after-cursor endpoint for clients that cannot stream. The browser feature reconnects by itself and sends the last event id, which is only a cursor, so the server replays from the stored run events (ENT-8).

Consequences: Good: simple, works over ordinary web infrastructure, updates can be announced to assistive technology. Bad: one long-lived connection per open view.

## AD-10 Resource-oriented interface with path versioning

Status: proposed. Serves: NFR-14, FR-41, FR-69, CR-5.

Context: Experience design and later clients need a stable contract.

Options: (1) resource-oriented requests with JSON; (2) action-style calls; (3) a flexible graph-style interface.

Outcome: option 1. Versioned path prefix, additive changes inside a version, idempotency keys on creating operations, cursor paging, one error shape with a reason code.

Consequences: Good: predictable and cacheable. Bad: several round trips for some screens, served by read models (QS-1).

## AD-11 One model gateway for every call to the reasoning service

Status: proposed. Serves: NFR-16, FR-52, NFR-21, CR-3.

Context: Cost, redaction, timeouts and provider independence all concern the same calls.

Options: (1) modules call the provider directly; (2) a shared client library; (3) a gateway component.

Outcome: option 3. It meters per run and account, applies budgets, redacts known secrets, treats timeouts as transient failures and hides the provider behind adapters.

Consequences: Good: cost control and provider portability in one place. Bad: a critical component and one more hop.

## AD-12 Runs, events and messages in time-partitioned append-only tables

Status: proposed. Serves: NFR-17, BR-9, BR-20, A-9, A-14.

Context: Event volume is the largest data volume, and retention expires data by age.

Options: (1) ordinary tables with row deletes; (2) time-partitioned tables with no update path, dropped whole at expiry; (3) a separate event store.

Outcome: option 2.

Consequences: Good: cheap expiry, immutability by construction. Bad: queries across partitions need care; revisit if volume outgrows the store.

## AD-13 Backups age out before the deletion deadline

Status: proposed. Serves: BR-24, NFR-17, P-6, CR-6.

Context: Deleted data must not survive in backups beyond the deadline.

Options: (1) delete from backups; (2) per-account encryption keys destroyed on deletion; (3) keep backups for less time than the deadline.

Outcome: option 3, with connection keys still destroyed on deletion (AD-8).

Consequences: Good: simple. Bad: restore points are limited to the backup window; recovery targets need defining (CR-6).

## AD-14 Server-side, revocable sessions

Status: proposed. Serves: BR-25, FR-4, FR-8, D-30, CR-11.

Context: Suspension and sign-out must take effect immediately.

Options: (1) signed stateless tokens; (2) server-side sessions; (3) both.

Outcome: option 2, with idle and absolute expiry taken from the security policy and cookies protected against script access and cross-site use.

Consequences: Good: immediate revocation. Bad: session lookups on each request, served from a fast store.

## AD-15 Target capabilities, not a provider

Status: open for provider selection at planning. Serves: NFR-4, NFR-16, D-25, A-14.

Context: The platform is not tied to a provider.

Options: (1) design for one provider's managed services; (2) design for capabilities available from several providers; (3) self-run everything.

Outcome: option 2. Required capabilities: relational store with automatic failover and point-in-time restore, secret and key management, autoscaled compute, encrypted backup storage, static delivery. The provider is chosen at planning against these criteria: data residency (D-25), availability of model providers in the region, cost model per run (P-15), maturity of the managed store, team familiarity, data transfer costs.

Consequences: Good: no early lock-in. Bad: some provider-specific conveniences are skipped.

## AD-16 Run the Next.js application as a long-running server

Status: proposed. Serves: FR-43, UX-7, NFR-4, NFR-12.

Context: The default stack serves the client and the platform API from one Next.js application. Live updates (AD-9) hold streams open for as long as a view is open.

Options: (1) a long-running Node server; (2) a request-limited serverless platform with an external real-time service.

Outcome: option 1. The reverse proxy must neither buffer nor cut the streams.

Consequences: Good: live updates need no extra service and the client and API stay one deployable. Bad: it fixes the deployment target to long-running compute (AD-15). This also answers the client approach the experience stage asked for: event streams that reconnect and resume from a cursor (AD-9), unsaved edits kept in browser storage and cleared at sign-out, and accessibility from the client surface's primitives plus automated audits (AD-20).

## AD-17 One package; worker and gateway as separate entry points; modules as folders

Status: proposed. The standalone shape is the product owner's choice. Serves: NFR-6, NFR-7, NFR-8, BR-3, BR-19.

Context: AD-1 and AD-5 need module boundaries, a separate run worker and a credential-holding gateway, while the Next.js application is request-driven. The project is one standalone package.

Options: (1) everything inside the Next.js server process, including scheduling and runs; (2) a workspace with a package per module and per application; (3) one standalone package where domain modules are folders, and the run worker and the action gateway are separate entry points built into their own deployables.

Outcome: option 3. Modules under `src/modules` (account, agents, creation, connections, chat, dashboard, operations, runs, runtime, model gateway, adapters) and shared code under `src/lib` (config, contracts, telemetry, data access, secrets). Each module exposes one public interface and others import only through it, enforced by lint rules. The worker (scheduler, orchestrator, runtime) and the gateway are built as separate bundles that contain only the code and dependencies they import, so the gateway's deployable holds no Next.js or React. The build step that does this is chosen when the build is scaffolded.

Consequences: Good: one dependency set and one set of scripts, nothing to publish between packages. Bad: boundaries rest on lint rules and on the bundling step, so a test checks that the gateway bundle imports nothing from the web code and that credential-handling code never reaches the web bundle.

## AD-18 SQL-first needs in one data-access folder

Status: proposed. Serves: NFR-5, NFR-8, NFR-17, BR-6, BR-9.

Context: The default ORM covers ordinary reads and writes. Four needs sit close to SQL: skip-locked claims (AD-4), row-level policies keyed to a per-transaction account context (AD-2), time-partitioned tables (AD-12) and partial uniqueness constraints.

Options: (1) the ORM's own features where they exist and hand-written SQL migrations for the rest, all inside one data-access folder; (2) hand-written SQL for these paths spread across the modules; (3) bypass the ORM for the whole data layer.

Outcome: option 1. The select builder has a locking clause with skip-locked and the ORM supports row-level security for the relational store; partitions are SQL migrations.

Consequences: Good: little raw SQL, in one reviewable place. Bad: isolation tests (NFR-8) must cover the data-access package; the repository helper library is small and young, so its use stays shallow and replaceable.

## AD-19 One contracts folder of shared validation definitions

Status: proposed. Serves: NFR-14, FR-54, FR-69, BR-22.

Context: The interface contract, event payloads and output format sections must be validated on both client and server.

Options: (1) contracts generated from server code; (2) hand-kept types; (3) one contracts folder of shared validation definitions.

Outcome: option 3. Output format sections (D-15) use the same definitions.

Consequences: Good: one definition for types and validation, visible in review. Bad: contract changes are changes to the contracts folder, so path versioning (AD-10) maps to contract versions.

## AD-20 Testing layers

Status: proposed. Serves: NFR-7, NFR-8, NFR-12, NFR-14, NFR-20.

Context: Several quality targets are verified by dedicated suites, not by feature tests.

Options: (1) unit tests only; (2) unit, cross-module and browser tests; (3) layer 2 plus release suites for isolation, seeded credentials, adversarial inputs and connector conformance.

Outcome: option 3. Unit and cross-module tests with the default runner, browser automation for end-to-end and accessibility checks, and the dedicated suites run in the release pipeline.

Consequences: Good: each security and quality target has a named test. Bad: the pipeline is longer; suites are staged by cost.

## AD-21 The gateway issues run tokens

Status: proposed. Serves: NFR-20, BR-3, TH-13.

Context: A run token must be signed with a key the agent runtime never reaches (AD-5), and the worker starts runs.

Options: (1) the worker signs; (2) the gateway issues a token when the worker asks, naming run, account and configuration version; (3) a separate signing service.

Outcome: option 2. The gateway alone holds the run token key and verifies what it issued.

Consequences: Good: the runtime holds no key material and no new service exists. Bad: starting a run needs one call to the gateway, and a gateway outage stops runs from starting, which matches failing closed.

## AD-22 A job queue library runs the runs; the scheduler stays

Status: accepted. Serves: NFR-4, AD-4. Evidence: SP-12.

Context: runs are claimed, leased, renewed and recovered by code the product wrote (AD-4), while the stack's default is a job queue in PostgreSQL.

Options: (1) keep the hand-built claim loop, leases and watchdog; (2) pg-boss for the queue only, the product's scheduler deciding when a run is due; (3) pg-boss for the queue and its cron for schedules.

Outcome: option 2. pg-boss holds one job per run with a heartbeat, one retry with backoff and a dead-letter queue; a job carries only the run id, and the worker reads the run under the account's scope. The scheduler keeps once, daily, weekly and monthly schedules in each account's time zone and the missed-run window.

Consequences: Good: the claim loop, lease renewal and watchdog go, and the queue is a maintained library. Bad: its schema sits outside row-level security, so payloads hold no account data, and installing it needs a migration role with schema rights; run status is still reconciled by the product.

## AD-23 Sessions stay the product's own

Status: accepted. Serves: AD-14, NFR-8. Evidence: SP-13.

Context: the stack's default for sign-in and sessions is Better Auth; the product signs in only through identity providers and a demo, with no passwords.

Options: (1) Better Auth with custom guards; (2) the product's own sessions, with a rate limit and expired-row clean-up kept in the database.

Outcome: option 2. Better Auth 1.7 stores session tokens in plain text and has no absolute session cap, both of which AD-14 requires; its main features (passwords, two factors) are not used here.

Consequences: Good: tokens stay hashed at rest and the 30-day cap holds. Bad: the session code (about 600 lines) and its tests remain the product's to maintain. Revisit: when Better Auth stores session tokens hashed in a stable release (its `session.storeTokenHash` proposal), adopt it with the absolute cap checked in the product's single session read.

## Technology facts

Facts about technology this project uses beyond the defaults.

| Fact                                                                                                                                                                      | Status               | Source and date                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------- |
| PostgreSQL 18 is the latest general-availability major; 19 is planned for general availability on 2026-11-19                                                              | verified (secondary) | postgresql.org snapshots and version listings, 2026-11-13                                         |
| Skip-locked row claims exist since 9.5                                                                                                                                    | verified (secondary) | project mailing list and guides, 2026-11-13                                                       |
| Row-level policies and declarative partitioning with detach exist in current majors                                                                                       | memory               | not re-verified                                                                                   |
| Authorization code flow with proof key (RFC 7636); current security guidance is RFC 9700; OAuth 2.1 is still an Internet-Draft                                            | verified (secondary) | search results, 2026-11-13                                                                        |
| Server-sent events are part of the WHATWG HTML Living Standard; the last event id header carries a cursor only                                                            | verified (partial)   | specification excerpt, 2026-11-13                                                                 |
| Next.js route handlers can return a stream usable for server-sent events; long-lived streams are a poor fit for serverless and edge runtimes, and proxies can buffer them | partial              | Tutorials and guides, 2026-11-13; recheck against the official documentation when building        |
| The Drizzle select builder has a locking clause with skip-locked for PostgreSQL                                                                                           | verified (partial)   | Reference documentation and a community answer, 2026-11-13; confirm against the installed version |
| Drizzle supports row-level security for PostgreSQL since ORM 0.36 and Kit 0.27                                                                                            | partial              | Site headline only; check the current policy syntax                                               |
| Partitioned tables and partial unique indexes via hand-written SQL migrations                                                                                             | memory               | not re-verified                                                                                   |

## Gate

Run 2026-11-13. A result without evidence reads "needs a read".

| Gate                                                  | Result                                        | Evidence                                                                                                                                                                                                                                |
| ----------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 References across folders                          | Pass                                          | Automated check: 0 errors                                                                                                                                                                                                               |
| G2 Everything in the definition is addressed          | Pass                                          | Automated coverage: every capability, entity, quality target, rule and external actor is cited. Ownership check: 14 entities, one owner each, notes the [architecture](../architecture.md#structure) section and the Data section agree |
| G3 Every design element traces to the definition      | Pass                                          | Automated: every component, interface, threat, scenario, decision and change request cites a definition item                                                                                                                            |
| G4 Quality targets have scenarios and tactics         | Pass for scenarios, needs a read for tactics  | Automated: all 21 targets have a scenario. Whether each tactic suffices needs a read. NFR-11, NFR-12 and NFR-13 are carried by experience design (CR-5)                                                                                 |
| G5 Threats mitigated or accepted                      | Needs a read                                  | 26 threats, none without a mitigation cell. Two rely on open decisions: TH-12 (CR-9) and TH-20 (CR-8)                                                                                                                                   |
| G6 State machines owned and safe to repeat            | Needs a read                                  | Run and schedule in the [runs](../architecture.md#runtime) section; agent, connection, creation session and account in its table of other state machines                                                                                |
| G7 Hard-to-reverse choices recorded                   | Needs a read                                  | 20 decisions, each with options, outcome and consequences (counted). Whether every hard-to-reverse choice has one needs a reader                                                                                                        |
| G8 Technology facts verified                          | Partial                                       | Versions, required runtime ranges, skip-locked claims, security guidance and the live-update standard verified. Next.js streaming and row-level policies are partial or from memory                                                     |
| G9 Assumption dependence stated                       | Needs a read                                  | the [inputs](../architecture.md#constraints-and-assumptions) section lists 13 assumptions with what changes if each changes                                                                                                             |
| G10 No requirement changed, no business decision made | Pass for the first part                       | No definition file edited. 11 change requests raised. Whether any design choice hides a business decision needs a read                                                                                                                  |
| G11 Consistency analysis                              | Done by the author, needs an independent read | Entity ownership scripted. State machines, interfaces, threat-to-mitigation references and failure probes checked by hand; three gaps found and fixed (other state machines, idempotency window, D-26)                                  |
| G12 No filler, no raw dumps                           | Needs a read                                  | Cannot be judged by the author                                                                                                                                                                                                          |
| G13 Every listed technology area decided              | Needs a read                                  | the [technology](../architecture.md#technology) section lists the project's own decisions, one area per row, each with a decision, open at planning or not used; generic defaults are in the stack defaults                             |

### Questions the definition left to design

- D-19 per-run approval: not in the run path; an approval hook is described in the [inputs](../architecture.md#constraints-and-assumptions) section for A-5.
- D-26 authenticated browsing: not in release 2.
- D-28 undoing actions: none in release 1 (the [runs](../architecture.md#runtime) section, AD-7).
- D-31 repeated skipped runs: stored every time, grouped for display (the [runs](../architecture.md#runtime) section).
- D-25, D-30 and D-32 are decided in the definition; CR-8, CR-11 and CR-2 record what the design takes from them.

### Limits

- The design is provider-neutral; the provider is chosen at planning (AD-15).
- The capacity model is arithmetic on stated figures. It has not been load-tested.
- Nothing was visually checked; there is no interface yet.
