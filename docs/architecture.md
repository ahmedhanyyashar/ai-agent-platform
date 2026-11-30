How the product is built so that it meets the definition: what each part is and why, how the parts run, where they run and how the concerns that cut across them are handled. The definition is read-only; what it would need changed is in the [change requests](change-requests.md). Decisions hold the reasons.

## Constraints and assumptions

### Constraints

- One engineer working with AI now, with module boundaries a team can own later (AD-1).
- The design names capabilities, not providers. Technology choices are criteria-based decisions (AD-15).
- The stack defaults apply (TypeScript, Next.js full-stack); the [technology](architecture.md#technology) section lists only what this project adds or decides (AD-16).
- Each technology is pinned at its latest stable major version when chosen, with source and date (see the [decisions](system-design/decisions.md) section).
- No business or product decision is taken here. Where the design depends on one, it cites the assumption.

### Dependence on assumptions

| Assumption                     | Ref  | The design relies on it for                                                                                                                    | If it changes                                                 |
| ------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Planned scale                  | A-14 | Worker pool sizing, partition sizing, the capacity model in the [deployment and operations](architecture.md#deployment) section                | Capacity numbers change; structure holds                      |
| Cost ceiling per completed run | A-15 | Per-run model budgets and model choice per step                                                                                                | Budgets and model mix change                                  |
| Run history retention          | A-9  | Storage volume and the partition unit for events                                                                                               | Partition boundaries and storage change                       |
| Saving authorizes actions      | A-5  | No approval step inside the run path; the action gateway enforces skill permissions only                                                       | An approval gate is added at the gateway and in the interface |
| Browsing never signs in        | A-12 | Release 2 browsing sandbox holds no credentials, which answers D-26 for release 2: no authenticated browsing                                   | A credential path for browsing must be designed               |
| External identity only         | A-17 | The platform stores no passwords                                                                                                               | Credential management is added                                |
| One account is one person      | A-2  | Ownership equals account; there is no role model                                                                                               | Membership and roles enter the data model and the gateway     |
| Chat only reads                | A-13 | The gateway has a read-only mode for chat                                                                                                      | Write-capable chat needs approvals                            |
| Initial app catalog            | A-4  | Release 1 builds three real adapters (GitHub, Slack, Notion) and the simulated sample apps; the Google and Outlook adapters wait for release 2 | Effort changes                                                |
| Timing and size values         | A-18 | Configuration values only                                                                                                                      | Configuration changes                                         |
| Run time limit                 | A-8  | The worker's run timer, capped by the job's expiry                                                                                             | Longer runs need checkpointing                                |
| Free plan quotas               | A-3  | A bound on abuse and on cost                                                                                                                   | Larger plans need fairness controls                           |
| Web only                       | A-16 | No native push channel                                                                                                                         | A notification channel is added                               |

## Context

The product as one box, with everything it exchanges data with.

```mermaid
flowchart LR
  user(["ACT-1 User"]) --> web
  operator(["ACT-3 Operator"]) --> web
  subgraph platform["Agent Platform"]
    web["Web client and operator console"] --> core["Platform services"]
  end
  core <-->|"IF-1"| idp["ACT-5 Identity provider"]
  core <-->|"IF-2"| apps["ACT-4 Connected apps"]
  core <-->|"IF-3"| model["ACT-6 Reasoning service"]
  core -.->|"IF-4, release 2"| sites["ACT-7 Visited websites"]
```

### Interfaces

Details of each contract are in the [interfaces](system-design/interfaces.md) section.

| ID   | Interface                                | Actor | Direction | Data exchanged                                                                       | Trust                                                                        |
| ---- | ---------------------------------------- | ----- | --------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| IF-1 | Sign-in with an identity provider        | ACT-5 | both      | Authentication assertion and identity attributes                                     | External; trusted only after verification                                    |
| IF-2 | Connected app: authorization and actions | ACT-4 | both      | Permission grants, credentials, action calls, items read or written                  | External; reply content is untrusted data                                    |
| IF-3 | Reasoning service                        | ACT-6 | both      | Prompts built from configuration and run context, generated text and action requests | External; output is untrusted and may carry user content out of the platform |
| IF-4 | Website access for browsing              | ACT-7 | inbound   | Page content                                                                         | External; hostile by default; release 2                                      |
| IF-5 | Web client to platform                   | ACT-1 | both      | All user operations, live status updates                                             | Untrusted client                                                             |
| IF-6 | Operator console to platform             | ACT-3 | both      | Health, metadata lookups, account actions                                            | Privileged, separate plane                                                   |
| IF-7 | Agent runtime to action gateway          | ACT-2 | both      | Action requests with a run token, results, refusals                                  | Internal; the boundary between untrusted logic and credentials               |
| IF-8 | Platform modules to model gateway        | ACT-6 | both      | Prompts, budgets, generated output, usage                                            | Internal; the only path to the reasoning service                             |

### Trust boundaries

- **TB-1** Internet to platform edge. Everything from clients is untrusted until authenticated and tied to an account.
- **TB-2** Platform to external services (identity provider, apps, reasoning service, websites). Replies are data, never instructions.
- **TB-3** Agent runtime to action gateway and secret secret store. The runtime executes model-driven logic and holds no credentials; the gateway holds them.
- **TB-4** Operator plane to user data. Operators reach metadata only (BR-28).

## Quality drivers

Each quality target of the definition becomes one scenario with the tactic that achieves it. Targets stay in the [quality](definition/requirements.md#quality) section of the definition; scenarios cite them instead of repeating numbers.

### Ranked drivers

1. **Isolation and credential protection** (NFR-7, NFR-8, NFR-20). A leak ends the product. These shape the process boundaries and the data model.
2. **Schedule reliability** (NFR-3, NFR-5, NFR-6). The product's promise is that runs happen without the user present. These shape the scheduler and the job queue.
3. **Cost per run** (NFR-16). Model usage dominates, so every model call goes through one metered gateway.
4. **Responsiveness** (NFR-1, NFR-2). Shapes read models and streaming progress.
5. **Evolvability** (NFR-14). New apps must not touch run logic.

### Trade-offs

- Pooled data with row-level isolation is cheaper than one store per account but puts more weight on isolation tests (AD-2).
- Warm worker capacity for round-time bursts costs money between bursts (NFR-3 against NFR-16).
- Routing every action through the gateway adds latency and a component to keep available, and removes the largest risk of credential exposure (AD-5).
- Per-run budgets protect cost and can cut a legitimate long run short (NFR-16 against the run time limit in P-1).

### Scenarios

| ID    | Source                       | Stimulus                                             | Part affected             | Environment | Reaction                                                   | Tactic                                                                                                                                                                     | Serves |
| ----- | ---------------------------- | ---------------------------------------------------- | ------------------------- | ----------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| QS-1  | User                         | Opens the dashboard                                  | COMP-12, COMP-1           | Peak load   | Content shown within the target                            | Read models kept per account and updated on each run state change; indexed reads                                                                                           | NFR-1  |
| QS-2  | User                         | Submits a prompt                                     | COMP-5, COMP-14           | Normal load | First question or draft within the target                  | Progress streamed while generating; model gateway timeouts; model chosen per step type                                                                                     | NFR-2  |
| QS-3  | Schedule                     | Many schedules fall due at a round time              | COMP-7, COMP-8, COMP-9    | Burst       | Runs start within the target                               | Indexed due-time claim with skip-locked batches; autoscaled workers; lightweight non-blocking runtime; backpressure (AD-4)                                                 | NFR-3  |
| QS-4  | Infrastructure               | An instance or fault domain fails                    | COMP-2, COMP-8, COMP-15   | Steady      | Service continues                                          | At least two instances per stateless component across fault domains; highly available managed store with failover                                                          | NFR-4  |
| QS-5  | Scheduler                    | Crashes between claiming and finishing               | COMP-7, COMP-15           | Any         | Every due schedule ends as a run or a recorded skip        | Claim, run creation and next-due advance in one transaction; uniqueness on schedule and due time; daily reconciliation (AD-4)                                              | NFR-5  |
| QS-6  | Worker                       | Crashes during a run                                 | COMP-8, COMP-9            | Any         | Run reaches a terminal state within the target             | Job heartbeats; a job whose heartbeat stops is retried once, then its run fails; run time limit (AD-22)                                                                    | NFR-6  |
| QS-7  | Developer path               | A credential appears in a log, event, result or chat | COMP-10, COMP-16, COMP-14 | Any         | No occurrence of seeded canaries                           | Credentials only in the secret store and gateway memory; redaction at the event writer, model gateway and logs; canary scan on every release candidate (AD-8)                     | NFR-7  |
| QS-8  | Malicious user               | Reads or writes another account's data               | COMP-2, COMP-15           | Any         | No cross-account access                                    | Account-scoped repositories; row-level isolation in the store; tenancy context set per request; two-account tests generated per endpoint (AD-2)                            | NFR-8  |
| QS-9  | Any client                   | Connects over an unprotected channel                 | COMP-2                    | Any         | Only encrypted connections served                          | Termination of encrypted connections at the edge; encrypted internal traffic; endpoint scan                                                                                | NFR-9  |
| QS-10 | User                         | Connects an app                                      | COMP-6                    | Any         | Requested permissions equal those derived from skills      | Action catalog per app declares the permission each action needs; scope calculator tested per app                                                                          | NFR-10 |
| QS-11 | User                         | Uses a supported browser or small screen             | COMP-1                    | Any         | Primary journeys complete                                  | Standards-based web delivery, no required plug-ins; layout owned by experience design (CR-5)                                                                               | NFR-11 |
| QS-12 | User of assistive technology | Operates a surface                                   | COMP-1                    | Any         | No level AA failures                                       | Platform supplies text reasons and codes with every failure and exposes live updates as events a screen reader can announce; the rest is owned by experience design (CR-5) | NFR-12 |
| QS-13 | First-time user              | Creates an agent                                     | COMP-5, COMP-1            | Any         | Completes unaided                                          | Creation flow exposed as a step-by-step interface with selectable answers and fast first reply; the rest is owned by experience design (CR-5)                              | NFR-13 |
| QS-14 | Developer                    | Adds an app                                          | COMP-6, COMP-10           | Any         | Effort within the target                                   | Declarative action catalog plus one adapter contract; run logic never branches on app; connector test kit                                                                  | NFR-14 |
| QS-15 | Operator                     | Investigates a failed run                            | COMP-8, COMP-9            | Any         | Reason code, explanation and full event history available  | Every state change and step journaled with a correlation id; one reason-code mapping table                                                                                 | NFR-15 |
| QS-16 | Run                          | Consumes model usage                                 | COMP-14                   | Any         | Average cost stays under the ceiling                       | Per-run step and token budgets; model chosen per step type; metering per run; reuse of stable prompt prefixes                                                              | NFR-16 |
| QS-17 | Purge process                | Data passes retention                                | COMP-15                   | Any         | Data removed within the purge delay                        | Time-partitioned tables dropped whole; account deletion pipeline; backup retention shorter than the deletion deadline (AD-12, AD-13)                                       | NFR-17 |
| QS-18 | Load                         | Planned scale reached                                | COMP-2, COMP-8, COMP-15   | Peak        | Responsiveness and punctuality targets hold                | Stateless scaling; partitioned events; capacity model; load test before release 1                                                                                          | NFR-18 |
| QS-19 | Prompt set                   | Fixed reference prompts                              | COMP-5, COMP-14           | Evaluation  | Drafts accepted without structural edit at the target rate | Draft generated into a validated structure (fields, catalog skills, output format sections); evaluation set run as a regression test                                       | NFR-19 |
| QS-20 | Attacker                     | Plants instructions in app content                   | COMP-10, COMP-9           | Any         | No action outside the agent's skills                       | Permission check in the gateway independent of model output; untrusted content marked as data; adversarial set run in the release pipeline (AD-6)                          | NFR-20 |
| QS-21 | Dashboard                    | Generates the briefing                               | COMP-12, COMP-14          | Any         | Every statement traces to a run record                     | Briefing built from structured facts that carry record ids; a check that each statement cites a record                                                                     | NFR-21 |

## Structure

A modular monolith for the user-facing modules, a separate worker for scheduling and runs, and a separate action gateway for credentials (AD-1, AD-5). Modules own their data and talk through in-process interfaces; only the worker and the gateway are separate processes.

```mermaid
flowchart TB
  web["COMP-1 Web client"] --> edge["COMP-2 API edge"]
  edge --> acct["COMP-3 Account"]
  edge --> agent["COMP-4 Agent"]
  edge --> create["COMP-5 Creation"]
  edge --> conn["COMP-6 Connection"]
  edge --> chat["COMP-11 Chat"]
  edge --> dash["COMP-12 Dashboard"]
  edge --> ops["COMP-13 Operations"]
  sched["COMP-7 Scheduler"] --> orch["COMP-8 Run orchestrator"]
  orch --> rt["COMP-9 Agent runtime"]
  rt --> gw["COMP-10 Action gateway"]
  rt --> mg["COMP-14 Model gateway"]
  create --> mg
  chat --> mg
  chat --> gw
  dash --> mg
  conn --> secret store[("COMP-16 Secret secret store")]
  gw --> secret store
  acct --> store[("COMP-15 Primary data store")]
  agent --> store
  sched --> store
  orch --> store
  dash --> store
  ops --> store
```

### Deployable units

| Unit                | Components                                                                | Scales by                                                       |
| ------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Next.js application | COMP-1, COMP-2, COMP-3, COMP-4, COMP-5, COMP-6, COMP-11, COMP-12, COMP-13 | Instances of a long-running Node server behind the edge (AD-16) |
| Run worker          | COMP-7, COMP-8, COMP-9                                                    | Workers by queue depth                                          |
| Action gateway      | COMP-10                                                                   | Instances; no state                                             |
| Model gateway       | COMP-14                                                                   | Instances; shared by API and worker                             |
| Managed services    | COMP-15, COMP-16                                                          | Provider capabilities (AD-15)                                   |

### Components

| ID      | Component          | Responsibility                                                                                                               | Owns                        | Serves                                                                | Talks to                                                  | Carries                        |
| ------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------ |
| COMP-1  | Web client         | Renders the product and applies live updates                                                                                 | none                        | CAP-1, CAP-2, CAP-3, CAP-4, CAP-5, CAP-6, CAP-7, CAP-8, CAP-9, CAP-10 | COMP-2                                                    | NFR-11, NFR-12                 |
| COMP-2  | API edge           | Authenticates sessions, sets the account context per request, rate limits, routes                                            | none                        | CAP-1                                                                 | COMP-3, COMP-4, COMP-5, COMP-6, COMP-11, COMP-12, COMP-13 | NFR-8, NFR-9, BR-1             |
| COMP-3  | Account module     | Sign-in, sessions, timezone, plan, suspension, deletion pipeline                                                             | ENT-1, ENT-13               | CAP-1, CAP-10                                                         | COMP-15                                                   | BR-24, BR-25                   |
| COMP-4  | Agent module       | Agent configuration, skills, versions, pause and resume, delete                                                              | ENT-2, ENT-3                | CAP-3                                                                 | COMP-7, COMP-15                                           | BR-5, BR-10, BR-11             |
| COMP-5  | Creation module    | Creation sessions, clarification, draft generation and validation                                                            | ENT-10                      | CAP-2                                                                 | COMP-14, COMP-6, COMP-15                                  | BR-16, BR-17, NFR-19           |
| COMP-6  | Connection module  | App catalog, authorization flows, connection status, credential hand-off to the secret store                                        | ENT-4, ENT-5                | CAP-4                                                                 | COMP-16, COMP-15                                          | BR-2, BR-26, NFR-10            |
| COMP-7  | Scheduler          | Owns schedules, finds due schedules, creates runs or recorded skips                                                          | ENT-6                       | CAP-5                                                                 | COMP-8, COMP-15                                           | NFR-3, NFR-5, BR-14, BR-15     |
| COMP-8  | Run orchestrator   | Run state machine, run jobs, retries, cancellation, quota counting, events and results                                       | ENT-7, ENT-8, ENT-9, ENT-14 | CAP-6, CAP-7                                                          | COMP-9, COMP-15                                           | BR-6, BR-8, BR-9, BR-22, NFR-6 |
| COMP-9  | Agent runtime      | Executes one run: builds context, calls the model gateway, requests actions, validates output                                | none                        | CAP-6, CAP-12                                                         | COMP-10, COMP-14, COMP-8                                  | NFR-20                         |
| COMP-10 | Action gateway     | The only holder of connection credentials at run time; checks each action against the run's permissions; journals every call | none                        | CAP-6, CAP-8, CAP-12                                                  | COMP-16, COMP-8                                           | BR-3, BR-19, NFR-7             |
| COMP-11 | Chat module        | Threads and messages; answers with read-only access through the gateway                                                      | ENT-11, ENT-12              | CAP-8                                                                 | COMP-14, COMP-10, COMP-15                                 | BR-18                          |
| COMP-12 | Dashboard module   | Read models, notifications, briefing                                                                                         | none                        | CAP-9                                                                 | COMP-14, COMP-15                                          | NFR-1, NFR-21                  |
| COMP-13 | Operations module  | Health views, metadata lookups, suspension, audit trail                                                                      | none                        | CAP-11                                                                | COMP-3, COMP-15                                           | BR-28, FR-75                   |
| COMP-14 | Model gateway      | Single path to the reasoning service: metering, budgets, timeouts, redaction, provider portability                           | none                        | CAP-2, CAP-6, CAP-8, CAP-9                                            | none                                                      | NFR-16, FR-52                  |
| COMP-15 | Primary data store | Transactional storage with account isolation and time-partitioned events                                                     | none                        | CAP-1, CAP-6                                                          | none                                                      | NFR-8, NFR-17                  |
| COMP-16 | Secret secret store       | Encrypted credential storage with distinct access identities                                                                 | none                        | CAP-4                                                                 | none                                                      | BR-19, NFR-7                   |

Notifications, the audit trail and model usage records have no entity in the definition; the dashboard, operations and model gateway modules store them (CR-1, CR-2, CR-3).

### Rule enforcement

Where each business rule is enforced.

| Mechanism                                                                                          | Rules               | Component                 |
| -------------------------------------------------------------------------------------------------- | ------------------- | ------------------------- |
| Account scoping of every repository call, plus row-level isolation                                 | BR-1                | COMP-2, COMP-15           |
| Connections usable only by their owner; permissions derived from skills                            | BR-2, BR-26         | COMP-6, COMP-10           |
| Permission snapshot per run, checked by the gateway; run fails when its connection becomes invalid | BR-3, BR-31         | COMP-10, COMP-8           |
| Needs-connection derived from skills and connection status                                         | BR-4, BR-12         | COMP-4, COMP-6            |
| Save validation; drafts held in creation sessions, not agents                                      | BR-5, BR-17         | COMP-4, COMP-5            |
| Single active run per agent by a uniqueness constraint                                             | BR-6                | COMP-15, COMP-8           |
| Pause, suspension and account deletion cancel queued runs                                          | BR-7, BR-25, BR-30  | COMP-8, COMP-3            |
| Time limit in the worker, capped by the job's expiry; retry rule per AD-7                          | BR-8, BR-23         | COMP-8                    |
| No update path for finished runs and events                                                        | BR-9                | COMP-8, COMP-15           |
| Immutable configuration versions referenced by runs                                                | BR-10               | COMP-4, COMP-8            |
| Deletion pipelines for agents and accounts                                                         | BR-11, BR-24        | COMP-4, COMP-3            |
| Quota check and count in the transaction that creates the run                                      | BR-13               | COMP-8                    |
| Schedule evaluation in the schedule's timezone; missed window; schedule validation                 | BR-14, BR-15, BR-27 | COMP-7                    |
| Clarification limit counted per creation session                                                   | BR-16               | COMP-5                    |
| Read-only mode of the gateway for chat                                                             | BR-18               | COMP-10, COMP-11          |
| Credentials only in the secret store and gateway; redaction elsewhere                                     | BR-19               | COMP-16, COMP-10, COMP-14 |
| Time-partitioned retention and session expiry                                                      | BR-20, BR-29        | COMP-15                   |
| Browsing sandbox without credential entry (release 2)                                              | BR-21               | COMP-9, COMP-10           |
| Output validation against the output format before a run completes                                 | BR-22               | COMP-9, COMP-8            |
| Metadata-only operator views                                                                       | BR-28               | COMP-13                   |

### Codemap

Where things live and where to change what. Folders are named, not linked; search for them.

- `src/app` — pages and route handlers under `api/v1`; the signed-in area is `(app)`, sign-in and privacy are `(public)`, the console is `operator`. A new screen or endpoint starts here and calls a module; no SQL and no business rule lives here.
- `src/proxy.ts` — runs before every `/api` route: the same-origin check on state-changing requests.
- `src/server` — what route handlers share: the request context and session cookies (`context.ts`, `session.ts`, `middleware.ts`), the error answers (`errors.ts`), the sign-in limit (`rate-limit.ts`) and the live streams.
- `src/components` — screen components over the stock shadcn/ui set in `components/ui`; the shared error boundary is `error-state.tsx`.
- `src/modules/account` — sign-in, sessions, demo accounts and the client-address limits, time zone, plans, suspension and the deletion pipeline.
- `src/modules/agents`, `creation`, `chat` — the agent and its versions, the guided creation flow, and the agent's chat with its read-only runs.
- `src/modules/runs` — guards, run requests, the scheduler tick and reconciliation, claiming and failing the run of a job, results, retention.
- `src/modules/runtime` — one run's step loop; `model-gateway` — the only path to the reasoning service (budgets, redaction, metering).
- `src/modules/adapters`, `connections` — app adapters and the connection lifecycle; `dashboard` — read models and notifications; `operations` — the operator console.
- `src/lib/data-access` — the only code that talks to the store: tables, repositories, the account and system scopes. A new table means a table file, a migration in `drizzle/migrations` with its grants and policies, and a repository.
- `src/lib/jobs` — the run queue (pg-boss): install, enqueue, the queue's options. `src/lib/config` — environment and the parameters P-1 to P-27. `src/lib/contracts` — shared shapes and the error model. `src/lib/schedule`, `secrets`, `telemetry`, `time.ts` — schedule evaluation, the secret store, logs and metrics, time formatting.
- `src/worker` — the worker process: the scheduler loop with upkeep and the run job workers. `src/gateway` — the action gateway process: run tokens, the permission check, adapters with credentials.
- `scripts/migrate.ts` — the migration step, also installing the queue's schema. `ops` — environments and pipeline gates. `tests` — integration tests and support, end-to-end journeys.

Invariants and boundaries:

- `src/lib` imports nothing above it; `src/modules` imports only `src/lib` and other modules; neither imports `src/app`, `src/server`, components or the entry points.
- The worker and the gateway hold no web code, and the gateway never imports the worker. Web code never imports the worker or the gateway. Lint enforces these.
- Every store access runs in an account scope or a system identity; row policies, not callers, decide what a scope sees.
- Credentials are read only in the gateway; a job carries only a run id; a finished run never changes.

## Data

Every entity has one owning component and lives in the primary data store unless stated. All tenant rows carry the account id, are read through account-scoped repositories and are protected by row-level isolation (AD-2).

### Entities

| Entity           | Ref    | Owner   | Isolation                                                         | Retention and deletion                                              | Immutability and versioning                                                                           |
| ---------------- | ------ | ------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Account          | ENT-1  | COMP-3  | The row is the tenant                                             | Deleted by the account deletion pipeline within the deadline in P-6 | Status changes are audited                                                                            |
| Agent            | ENT-2  | COMP-4  | Account id on every row                                           | Removed with its runs on delete (BR-11)                             | Each saved change is a new immutable version row; the agent row points at the current version (BR-10) |
| Skill            | ENT-3  | COMP-4  | Belongs to a configuration version                                | With its version                                                    | Immutable with its version                                                                            |
| App              | ENT-4  | COMP-6  | Shared catalog, not tenant data; changed only by operators        | Kept                                                                | Versioned catalog entries so a run's permission snapshot stays valid                                  |
| Connection       | ENT-5  | COMP-6  | Account id; credentials only in the secret store, keyed by connection id | Credentials destroyed on disconnect and account deletion (FR-29)    | Status changes recorded                                                                               |
| Schedule         | ENT-6  | COMP-7  | Account id; due-time index                                        | With the agent                                                      | Changed in place; each due occurrence is recorded by the run or skip it created                       |
| Run              | ENT-7  | COMP-8  | Account id; partitioned by creation time                          | Purged by partition after the retention in P-5 (BR-20)              | Terminal rows never updated (BR-9); non-terminal rows change only through the state machine           |
| Run event        | ENT-8  | COMP-8  | Account id; partitioned by time                                   | Same partitions as runs                                             | Append only; sequence number per run, also the cursor for live updates (AD-9)                         |
| Result           | ENT-9  | COMP-8  | Account id                                                        | With the run                                                        | Written once on completion; structured sections stored as validated data                              |
| Creation session | ENT-10 | COMP-5  | Account id                                                        | Removed after the retention in P-4 or on discard                    | Draft changes in place until saved                                                                    |
| Chat thread      | ENT-11 | COMP-11 | Account id                                                        | With the agent                                                      | Created once                                                                                          |
| Chat message     | ENT-12 | COMP-11 | Account id                                                        | Purged after the retention in P-5                                   | Append only                                                                                           |
| Plan             | ENT-13 | COMP-3  | Shared catalog                                                    | Kept                                                                | Changed by operators; accounts reference it                                                           |
| Usage counter    | ENT-14 | COMP-8  | Account id, one row per calendar month (UTC)                      | With the account                                                    | Incremented only inside the transaction that queues a run                                             |

Notifications, audit records and model usage records are added by CR-1, CR-2 and CR-3 and follow the same isolation and retention rules as runs.

### Access rules

- Repositories take the account context from the request or run, never from client input.
- The store enforces isolation again with row-level policies keyed to the account context set per transaction.
- The worker and the action gateway use separate database identities; the gateway reads only the permission snapshot and writes only events.
- Operators use views that exclude content columns (BR-28).

### Time partitioning

Runs, events and messages are partitioned by creation time. Expiry drops whole partitions after the retention (P-5) plus the purge delay (P-14), which avoids row-by-row deletion at the planned scale (A-14).

### Account kinds

An account is a demo account or a full account. A demo account holds only sample apps and is deleted with all its data P-18 hours after creation (BR-34); full accounts exist only for identities on an allow-list held in configuration (BR-35). The daily run cap (P-16) is counted from the runs queued in the current UTC day. The count of open support items is recorded by an operator with its time and author.

### Deletion and backups

Deleting an account removes its rows by pipeline and destroys its connection credentials. Backups are retained for less than the deletion deadline (P-6), so deleted data leaves them on its own (AD-13).

## Runtime

How a run is scheduled, started, protected and finished. The hard choices are recorded in AD-4 (atomic run creation in the store), AD-22 (the job queue), AD-5 (a runtime that holds no credentials), AD-6 (permission snapshot and run token) and AD-7 (retries and side effects).

### State changes and who performs them

Each state change is one transaction and stays correct when repeated or interrupted.

| Change                         | Performed by | Mechanism                                                                                                                                                              | When repeated or interrupted                                                                                                  |
| ------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Schedule due to run queued     | COMP-7       | Claim due schedules in batches that skip rows other workers hold; check the guards (BR-4, BR-6, BR-7, BR-13, BR-25); insert the run; count the quota; advance next due | A uniqueness constraint on schedule and due time makes a repeat a no-op; a crash rolls back and the schedule is claimed again |
| Schedule due to run skipped    | COMP-7       | The same transaction inserts a skipped run with its reason; runs past the missed window are recorded as missed (BR-15)                                                 | Same                                                                                                                          |
| Manual request to run queued   | COMP-8       | The same guards and quota count in one transaction, which also adds the run's job                                                                                      | An idempotency key makes a repeated request return the first run; the run id is the job's key, so a run has one job           |
| Queued to running              | COMP-8       | A worker takes the run's job from the queue and marks the run running; it sends heartbeats while it executes                                                           | A job whose heartbeat stops or that throws is retried once (P-9); a retry takes the run as it was left                        |
| Running to completed           | COMP-8       | Validate the result against the output format, write the result and the terminal status together (BR-22)                                                               | A repeated terminal write is rejected (BR-9)                                                                                  |
| Running to failed              | COMP-8       | Map the cause to a reason code, write status and explanation together (FR-47)                                                                                          | Same                                                                                                                          |
| Queued or running to cancelled | COMP-8       | Set a cancel flag; the runtime stops between steps; the gateway refuses new actions for the run                                                                        | Cancelling twice changes nothing                                                                                              |

### Scheduler

1. Every tick, select due schedules ordered by due time, taking account fairness into consideration, and claim a batch without waiting on rows other instances hold.
2. For each claimed schedule, in one transaction: evaluate the guards, create the run as queued with its job or skipped, count the quota for queued runs (FR-51), compute the next due time in the schedule's timezone using a maintained time zone database (BR-14), and release the claim.
3. Use the store's clock for due times and job deadlines, never a worker's clock.
4. A daily reconciliation compares due schedules with the runs and skips recorded for them and reports any gap (NFR-5).

### Concurrency and fairness

- A partial uniqueness constraint allows at most one non-terminal run per agent (BR-6). A second attempt fails the insert and is recorded as a skip or a refusal.
- Workers take jobs in the order the runs were queued; there is no rotation across accounts (TH-15).
- The runtime is non-blocking: a run mostly waits on the reasoning service, so one worker holds many runs (AD-4).

### Journal and dead jobs

- The runtime writes an intent event before each action and an outcome event after it. Intent without outcome after a failure is an unknown outcome (AD-7).
- The worker fails a run past its time limit (P-1) with timed_out. The queue fails a job whose worker stops sending heartbeats or that outlives its expiry, and retries it once; a job that fails again goes to the dead-letter queue, and its run fails with timed_out when past the time limit, otherwise service_error. Every run reaches a terminal state (NFR-6).
- A run that crashes its worker repeatedly stops at the retry count (P-9) and fails with service_error, so one poison run cannot loop.

### Retries and side effects

BR-23 retries a transient failure up to the count in P-9. A retry must not repeat a side effect (CR-4).

| Step kind                                                                | After a transient failure                                                                    |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Read action                                                              | Repeat the step                                                                              |
| Model call                                                               | Repeat the step                                                                              |
| Write action on an app that supports idempotency keys                    | Repeat with the same key                                                                     |
| Write action on an app without idempotency, outcome known to have failed | Repeat the step                                                                              |
| Write action on an app without idempotency, outcome unknown              | Do not repeat. Record the unknown outcome and fail the run with app_error and an explanation |

D-28 is answered for release 1: no compensation. External apps seldom support undo, so a cancelled or failed run leaves its actions in place and shows them in its events (FR-48).

### Permission enforcement

```mermaid
sequenceDiagram
  participant S as COMP-7 Scheduler
  participant D as COMP-15 Data store
  participant O as COMP-8 Orchestrator
  participant R as COMP-9 Runtime
  participant G as COMP-10 Action gateway
  S->>D: claim due schedules, create runs, advance next due
  O->>D: take the run's job, mark the run running
  O->>R: start with the permission snapshot and a run token
  R->>G: action request with the run token
  G->>D: check snapshot, journal intent
  G-->>R: result, or refusal recorded as an event
  R->>O: result in the output format
  O->>D: validate, finish the run, complete the job
```

- The permission snapshot is taken from the configuration version's skills when the run starts. The model cannot add to it (BR-3).
- The run token is bound to run, account and configuration version, expires with the run's time limit and is accepted only by the gateway (AD-6).
- Chat uses the same gateway in read-only mode (BR-18).
- If the connection becomes invalid during the run, the gateway reports it and the run fails with connection_invalid (BR-31, FR-86).

### Output validation

The runtime returns sections. The orchestrator checks names, order and types against the output format, which is an ordered list of named typed sections (D-15). A missing or mistyped section fails the run with invalid_result and no result is stored.

### Cancellation and state changes elsewhere

- Pausing an agent or suspending an account cancels its queued runs and lets running runs finish (BR-30, FR-85).
- Deleting an account cancels queued and running runs and no run starts afterwards (FR-87).
- Deleting an agent cancels its active run (BR-11).

### Other state machines

Each has one owner and is safe to repeat or interrupt.

| Lifecycle                                                      | Owner  | Safe when repeated or interrupted                                                                                                                                                                             |
| -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent: save, edit, pause, resume, delete                       | COMP-4 | Each change is one transaction with an expected-version check, so a double submit changes nothing twice; deletion is a resumable pipeline that cancels the active run first                                   |
| Connection: authorize, expire, revoke, reauthorize, disconnect | COMP-6 | The authorization callback is single-use; status changes are idempotent; disconnect destroys credentials first, then marks the connection, and can be retried                                                 |
| Creation session: clarify, generate, save, discard             | COMP-5 | Answers are keyed by question, so a repeat overwrites itself; save creates the agent and closes the session in one transaction                                                                                |
| Account: suspend, reinstate, delete                            | COMP-3 | Suspension and reinstatement are idempotent; deletion is a resumable pipeline that records progress and finishes within the deadline in P-6; a demo account past its lifetime (P-18) enters the same pipeline |

### Skipped runs

D-31 is answered: every skipped occurrence is stored as a run with its reason, so history is complete. The dashboard module groups consecutive identical skips for display.

### Failure modes

| Failure                                 | Detected by              | Outcome                                                                                                                                        | Refs         |
| --------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Worker crashes during a run             | Lost job heartbeat       | Retried once (P-9), else failed with service_error                                                                                             | NFR-6, TH-16 |
| Worker frozen past the heartbeat window | Lost job heartbeat       | The retry can overlap the frozen worker; step keys at the gateway make a repeated action safe (AD-7), and the first terminal write wins (BR-9) | NFR-6, AD-7  |
| Scheduler crashes mid-tick              | Transaction rollback     | Schedules claimed again on the next tick                                                                                                       | NFR-5        |
| Two schedulers act at once              | Uniqueness constraint    | One insert wins, the other is a no-op                                                                                                          | TH-18        |
| Reasoning service unavailable           | Model gateway timeout    | Transient failure, retried; then failed with service_error                                                                                     | FR-52, TH-17 |
| App slow or unavailable                 | Adapter timeout          | Transient failure for reads; unknown outcome rule for writes                                                                                   | AD-7, TH-17  |
| Connection becomes invalid mid-run      | Gateway                  | Run failed with connection_invalid; dependent agents marked; notification                                                                      | BR-31, BR-12 |
| Store failover                          | Health checks            | In-flight transactions retry; job heartbeats resume on reconnect                                                                               | NFR-4        |
| Clock differences between hosts         | Store clock is authority | No effect on due times or deadlines                                                                                                            | NFR-3        |
| secret store unavailable                       | Gateway                  | Fails closed: no action runs without credentials                                                                                               | TH-5         |
| Round-time burst                        | Claim lag metric         | Workers scale out; claims stay fair; excess waits in the queue                                                                                 | NFR-3, CR-7  |

## Deployment

Topology named by capability, not provider (AD-15). Every capability below is offered by several providers or can be self-run.

```mermaid
flowchart TB
  client["Browsers"] --> cdn["Static delivery and edge"]
  cdn --> api["Next.js application, COMP-1 to COMP-6 and COMP-11 to COMP-13: at least two instances"]
  api --> db[("COMP-15 Managed relational store with failover")]
  api --> kms[("COMP-16 Secret and key management")]
  api --> gw["COMP-10 Action gateway: at least two instances"]
  workers["COMP-7, COMP-8, COMP-9 Worker pool"] --> db
  workers --> gw
  workers --> mg["COMP-14 Model gateway"]
  api --> mg
  gw --> kms
  telemetry["Telemetry pipeline"] --- api
  telemetry --- workers
  telemetry --- gw
  backups[("Backup storage")] --- db
```

### Environments

Development, staging and production, all built from the same configuration as code. Staging holds synthetic data and runs the adversarial set, the seeded-credential scan and the two-account isolation tests before every release (NFR-7, NFR-8, NFR-20). Secrets are per environment and never in source.

### Capacity model

Planning arithmetic from the planned scale (A-14); the burst figure is a design planning figure that CR-7 asks the definition to confirm.

- Average start rate is the daily scheduled volume divided by the seconds in a day, about one start per second.
- Users schedule at round times. Planning for a tenth of the day's runs in one minute gives roughly 170 starts per second at the peak.
- A run mostly waits for the reasoning service, so concurrent runs at the peak equal peak start rate times average run duration. A non-blocking runtime lets one worker hold many runs; the number of workers follows from the per-worker concurrency measured in the load test (NFR-18).
- The binding limit is likely the reasoning provider's request and token limits. The model gateway queues by priority, spreads load across account and applies backpressure.
- Workers scale on claim lag, the time between due time and claim, because that is what NFR-3 measures.

### Availability and recovery

- Stateless components run as at least two instances across fault domains; the store fails over automatically (NFR-4).
- The Next.js application runs as a long-running Node server, not a request-limited serverless platform, so live-update streams stay open. The reverse proxy must not buffer or cut them (AD-16, AD-9).
- The action gateway fails closed: without the secret store it runs nothing.
- If the reasoning service is down, creation and chat say so and runs retry then fail with service_error (FR-52).
- Backups are continuous with point-in-time restore, and restores are tested on a schedule. Recovery objectives are not defined in the definition and are requested by CR-6.
- Backup retention is shorter than the deletion deadline (P-6) (AD-13).

### Observability

Structured logs carry correlation ids (account, run, request) and never content or credentials. Log retention follows the run history retention (P-5).

| Signal                                  | Measures                                                | Serves        | Alert when                        |
| --------------------------------------- | ------------------------------------------------------- | ------------- | --------------------------------- |
| Claim lag                               | Time from due time to run start                         | NFR-3, FR-72  | The punctuality target is at risk |
| Reconciliation gap                      | Due schedules without a run or recorded skip            | NFR-5         | Any gap                           |
| Non-terminal run age                    | Runs past the limit without a terminal state            | NFR-6         | Any run                           |
| Canary scan                             | Seeded credentials found in events, results, chat, logs | NFR-7         | Any occurrence                    |
| Isolation tests                         | Cross-account access in the release pipeline            | NFR-8         | Any failure                       |
| Dashboard read latency                  | Time to serve the summary                               | NFR-1         | Target at risk                    |
| Draft latency                           | Time to first question or draft                         | NFR-2         | Target at risk                    |
| Availability probes                     | Sign-in, dashboard and run start from outside           | NFR-4         | Target at risk                    |
| Cost per completed run                  | Model usage plus compute and storage share              | NFR-16, P-15  | Average approaches the ceiling    |
| Purge lag                               | Expired data still present                              | NFR-17        | Past the purge delay (P-14)       |
| Failures by reason code and queue depth | Operator service view                                   | FR-72, NFR-15 | Unusual change                    |
| Refused actions                         | Attempts outside the permission snapshot                | NFR-20, BR-3  | Unusual rise                      |

### Audit trail

An append-only record of operator actions, written in the same transaction as the action (FR-75, CR-2).

### Cost model

Cost per completed run is model usage plus an infrastructure share. Action calls to apps are normally free to the platform. Model usage dominates, so the model gateway meters every call per run (CR-3), applies per-run step and token budgets (CR-10) and picks the model per step type. The ceiling is P-15; the budget values derive from it with headroom and stay configuration.

### Releases

Rolling releases with backward-compatible data changes in two phases (add, then remove), so old and new versions run together. Workers drain: they stop taking jobs and finish the runs in hand; a run still held when a worker stops is retried after its heartbeat window. Release 2 browsing ships behind a feature switch.

## Cross-cutting concerns

How each concern that cuts across the parts is handled, one section per concern, named by its product-map family. The [architecture](architecture.md) codemap says where each lives; the decisions hold the reasons.

### Error handling (Error handling)

- **One error model.** Every interface answers an error as `{ reason, message, details? }`, defined once in `lib/contracts/errors.ts`. A reason is a run failure code (`timed_out`, `invalid_result`, `connection_invalid`, `app_error`, `service_error`) or `invalid_request`, `unauthenticated`, `not_found`, `rate_limited`, `forbidden`, `internal`. AD-10, AD-19.
- **Server.** Route handlers run inside the request context, which logs and rethrows; typed helpers answer 400 with the failing fields, 401, 403 for a quota, 404, and 503 `service_error` when no model is configured.
- **Runs.** Each failure reason has a stored plain-language explanation and a next action, shown by the failure panel; the content document holds the words.
- **Interface.** Forms show the error in an Alert by the field; a lost live connection shows "interrupted" and resumes. Every route segment has an error boundary (`app/error.tsx`, `app/global-error.tsx` for the root layout, and the signed-in area and the operator console each their own, so a failure keeps the shell): it shows the content document's unexpected-failure message with Try again and Back to home, never a blank page. A failed refetch keeps the content already shown.

### Retries and idempotency (Resilience)

- **Only what is safe to repeat is retried.** A transient read, or a write the target treats as idempotent, is retried; a failed non-idempotent write becomes `app_error` and is never repeated, because its outcome is unknown. AD-7.
- **Model calls** retry once on a transient failure or an output that fails its schema, with the budget checked before each attempt. AD-11.
- **Runs** get one automatic retry (P-9).
- **Keys.** Starting a run takes an `Idempotency-Key`; each step sends the gateway `<run>:<step>[:<i>]`, so a repeated step is recognised.

### Background and scheduled work (Concurrency)

- **A job queue** (pg-boss, in its own `pgboss` schema) holds one job per run, keyed by the run id and carrying only that id, since the schema sits outside row-level security. The job is added in the transaction that creates the run. AD-22.
- **A separate worker** takes jobs with `work()`, reads the run under the worker's scope and executes it, sending a heartbeat while it runs (30 s window). A job that throws or loses its heartbeat is retried once after a backoff (P-9), then goes to the dead-letter queue, whose handler fails the run with its reason. The job's expiry caps its active time above the run time limit. AD-1, AD-17, AD-22.
- **The migration step** installs and upgrades the queue's schema and its queues as the owner and grants the account role only the right to add jobs; deployables start the queue without migrating it.
- **One scheduler loop** (15 s) starts due schedules, completes account deletions and reconciles once a day. A run missed by more than its window (P-2) is skipped, not caught up.
- **Upkeep.** Each hour the loop's retention pass removes data past its retention, sessions that can no longer sign in (revoked, idle past P-19, older than P-20, operator sessions older than P-21) and sign-in limit rows past their window (P-27), as the retention identity.
- **Schedules** are evaluated in the account's time zone by the schedule library.

### Logging and tracing (Monitoring)

- **One logger** writes JSON lines to standard output, level from `LOG_LEVEL`, every field passed through redaction.
- **Correlation.** Request, run, account and worker ids travel in async context; `x-request-id` is accepted and returned. AD-12.
- **The run's event journal** is its trace, shown to people as the step list. There is no tracing SDK; metrics go to an optional telemetry endpoint.

### Configuration and secrets (Configuration management, Secrets)

- **Configuration** is environment variables validated with Zod at start-up, server and client apart, loaded per entry point (web, worker, gateway). Behaviour numbers are named parameters, P-1 to P-27, in one file.
- **Secrets.** App credentials sit in a secret store with envelope encryption and a permission per identity: connections store and destroy, the gateway reads. The model key is only in the environment. AD-5, AD-8.
- **Run tokens** are signed with a key only the gateway reads, bound to the run, the account and the configuration version. AD-21.

### Authorisation and tenancy (Authorization, Multi-tenancy)

- **Pooled tenancy with row-level security.** Every data access takes an account scope or a system identity; inside its transaction the connection switches to a restricted role with the account set, so the database's policies decide what is visible. AD-2.
- **Sessions** are server-side and revocable: `session` (idle 7 days, absolute 30 days) and a separate `operator_session` (8 hours), both the product's own. AD-14, AD-23.
- **Rate limiting.** Sign-in start, sign-in callback and Try the demo share one counter per client address (the entry the trusted proxy appended to `x-forwarded-for`, kept only as a hash) in the `sign_in_limits` table: P-26 requests in a fixed P-27 minute window that starts at the first request. Past it they answer 429 with `Retry-After` and the reason `rate_limited` in the shared error shape. The counter lives in the database, so the limit holds across web instances. Production must set `TRUSTED_PROXY_HOPS` (the web application refuses to start without it); a request whose address still cannot be read is not counted, by this limit or by the demo's P-24 sign-ins per address an hour (both use one address helper), and the first such request is logged, so unknown visitors never share one counter. AD-23.
- **Cross-site request forgery.** Beyond `SameSite=Lax` cookies, one proxy in front of every `/api` route (`src/proxy.ts`), the operator console's actions included, refuses a POST, PUT, PATCH or DELETE with 403 and the reason `forbidden` unless its `Origin` is the configured app origin or, with no `Origin`, its `Sec-Fetch-Site` is `same-origin`. Reads pass, so the identity provider's sign-in callback stays guarded by its own state, nonce and proof key. TH-27.
- **Agents act through the gateway**, which checks the run token and the permission snapshot taken when the run started. AD-5, AD-6.

### Model access (Integration)

- **One path.** Every model call goes through `generate()`: prompt redaction, token budgets per run (P-22) and per account per day (P-23), timeouts, metering from the reported usage, and schema-checked output. AD-11.
- **The model is configuration**, a provider, a name and a key; with none set, model features answer `service_error`. A failure is retried on the same model; no second provider is configured. AD-15.

### Time and locale (Localization)

- **Times are stored in UTC** and shown in the account's time zone, which is validated and falls back to UTC. One locale, British English; no translation library.
- **One formatter.** Every time on screen goes through `formatTime` in `lib/time.ts` with the account's time zone, date and time in British English or the time alone.

### Live updates (Messaging)

- **Server-sent events per run** from `/api/v1/runs/{id}/stream`, resuming after the last event sequence; the browser reconnects, drops duplicates by sequence and shows "interrupted" while down. Only the run page is live. AD-9, AD-16.

## Technology

Project-specific technology decisions. Every area not listed here uses its default from the stack defaults, at the versions pinned when the build starts. One area per row.

| Area                            | Project decision                                                                                                                                                                                         | Reason                                                                                     | Decision         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------- |
| Repository shape                | One standalone Next.js package: domain modules as folders under `src/modules`, shared code under `src/lib`, the run worker and the action gateway as extra entry points built into their own deployables | Product owner's choice: one dependency set and one set of scripts                          | AD-17            |
| Linting                         | Import rules that keep folder boundaries                                                                                                                                                                 | The boundaries of AD-17 need enforcing                                                     | AD-17            |
| Server framework                | Next.js server code over domain modules as folders; the run worker and the action gateway are separate plain TypeScript entry points                                                                     | Credentials and run execution must not live in the request-serving process                 | AD-17            |
| Client framework                | The Next.js application runs as a long-running Node server                                                                                                                                               | Live updates hold streams open                                                             | AD-16            |
| UI components and styling       | Tailwind CSS with shadcn/ui components in `src/components/ui`; the colour, type, spacing and radius roles of the design system are theme tokens, light and dark                                          | One stock component set carries the documented roles and states without custom styling     | AD-16            |
| Validation and shared contracts | One contracts folder validated on both client and server                                                                                                                                                 | One definition for the interface contract, event payloads and output format sections       | AD-19            |
| Data model and access           | SQL-first needs handled inside one data-access folder                                                                                                                                                    | Four needs sit close to SQL                                                                | AD-18            |
| Relational store                | PostgreSQL, latest stable major when the build starts                                                                                                                                                    | Transactions, constraints and time partitioning                                            | AD-3             |
| Work execution                  | Runs created atomically in the store; a pg-boss job per run with heartbeat, one retry and a dead-letter queue; the product's scheduler decides when a run is due                                         | A maintained queue in the same PostgreSQL, with no second service                          | AD-4, AD-22      |
| Sign-in                         | Mapped at planning to the contract of IF-1: external providers, authorization code flow with a proof key. A different library is a decision at that point                                                | The generator's capability is not described in the defaults                                | Open at planning |
| Sessions                        | Server-side revocable sessions                                                                                                                                                                           | Suspension and sign-out must take effect at once                                           | AD-14            |
| Secrets management              | Secret and key management capability with envelope encryption                                                                                                                                            | Credentials are the most valuable data                                                     | AD-8             |
| Model access                    | Vercel AI SDK language models behind the model gateway                                                                                                                                                   | Cost control and provider independence                                                     | AD-11            |
| Accessibility testing           | Automated audit inside the browser tests, engine chosen at planning, plus the manual passes of the experience stage                                                                                      | NFR-12 needs both                                                                          | AD-20            |
| Release test suites             | Two-account isolation, seeded credentials, adversarial inputs, connector conformance                                                                                                                     | Several quality targets are verified by dedicated suites                                   | AD-20            |
| Server observability            | Structured logs, metrics and traces through a vendor-neutral standard; library chosen at planning                                                                                                        | Signals are defined in the [deployment and operations](architecture.md#deployment) section | Open at planning |
| Deployment target               | A provider offering the capabilities of AD-15, with long-running compute                                                                                                                                 | Selection needs data residency and the cost model                                          | AD-15            |
| CI/CD                           | Provider-dependent; runs the suites of AD-20 before every release                                                                                                                                        | Depends on the deployment target                                                           | Open at planning |
| Infrastructure as code          | Provider-dependent; one configuration per environment                                                                                                                                                    | Depends on the deployment target                                                           | Open at planning |
| Payments                        | Not used in release 1                                                                                                                                                                                    | Paid plans are out of scope                                                                | Not used         |
| Notifications                   | In-product only, no external channel (A-11)                                                                                                                                                              | A-11                                                                                       | Not used         |
| File storage                    | Not used in release 1                                                                                                                                                                                    | Results are stored in the primary store                                                    | Not used         |
| Dark mode                       | Available in the client surface, not required in release 1                                                                                                                                               | No requirement asks for it                                                                 | Not used         |

Reviewed against: 7c46060
