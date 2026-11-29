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
  conn --> vault[("COMP-16 Secret vault")]
  gw --> vault
  acct --> store[("COMP-15 Primary data store")]
  agent --> store
  sched --> store
  orch --> store
  dash --> store
  ops --> store
```

## Deployable units

| Unit                | Components                                                                | Scales by                                                       |
| ------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Next.js application | COMP-1, COMP-2, COMP-3, COMP-4, COMP-5, COMP-6, COMP-11, COMP-12, COMP-13 | Instances of a long-running Node server behind the edge (AD-16) |
| Run worker          | COMP-7, COMP-8, COMP-9                                                    | Workers by queue depth                                          |
| Action gateway      | COMP-10                                                                   | Instances; no state                                             |
| Model gateway       | COMP-14                                                                   | Instances; shared by API and worker                             |
| Managed services    | COMP-15, COMP-16                                                          | Provider capabilities (AD-15)                                   |

## Components

| ID      | Component          | Responsibility                                                                                                               | Owns                        | Serves                                                                | Talks to                                                  | Carries                        |
| ------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------ |
| COMP-1  | Web client         | Renders the product and applies live updates                                                                                 | none                        | CAP-1, CAP-2, CAP-3, CAP-4, CAP-5, CAP-6, CAP-7, CAP-8, CAP-9, CAP-10 | COMP-2                                                    | NFR-11, NFR-12                 |
| COMP-2  | API edge           | Authenticates sessions, sets the account context per request, rate limits, routes                                            | none                        | CAP-1                                                                 | COMP-3, COMP-4, COMP-5, COMP-6, COMP-11, COMP-12, COMP-13 | NFR-8, NFR-9, BR-1             |
| COMP-3  | Account module     | Sign-in, sessions, timezone, plan, suspension, deletion pipeline                                                             | ENT-1, ENT-13               | CAP-1, CAP-10                                                         | COMP-15                                                   | BR-24, BR-25                   |
| COMP-4  | Agent module       | Agent configuration, skills, versions, pause and resume, delete                                                              | ENT-2, ENT-3                | CAP-3                                                                 | COMP-7, COMP-15                                           | BR-5, BR-10, BR-11             |
| COMP-5  | Creation module    | Creation sessions, clarification, draft generation and validation                                                            | ENT-10                      | CAP-2                                                                 | COMP-14, COMP-6, COMP-15                                  | BR-16, BR-17, NFR-19           |
| COMP-6  | Connection module  | App catalog, authorization flows, connection status, credential hand-off to the vault                                        | ENT-4, ENT-5                | CAP-4                                                                 | COMP-16, COMP-15                                          | BR-2, BR-26, NFR-10            |
| COMP-7  | Scheduler          | Owns schedules, finds due schedules, creates runs or recorded skips                                                          | ENT-6                       | CAP-5                                                                 | COMP-8, COMP-15                                           | NFR-3, NFR-5, BR-14, BR-15     |
| COMP-8  | Run orchestrator   | Run state machine, claims, leases, retries, cancellation, quota counting, events and results                                 | ENT-7, ENT-8, ENT-9, ENT-14 | CAP-6, CAP-7                                                          | COMP-9, COMP-15                                           | BR-6, BR-8, BR-9, BR-22, NFR-6 |
| COMP-9  | Agent runtime      | Executes one run: builds context, calls the model gateway, requests actions, validates output                                | none                        | CAP-6, CAP-12                                                         | COMP-10, COMP-14, COMP-8                                  | NFR-20                         |
| COMP-10 | Action gateway     | The only holder of connection credentials at run time; checks each action against the run's permissions; journals every call | none                        | CAP-6, CAP-8, CAP-12                                                  | COMP-16, COMP-8                                           | BR-3, BR-19, NFR-7             |
| COMP-11 | Chat module        | Threads and messages; answers with read-only access through the gateway                                                      | ENT-11, ENT-12              | CAP-8                                                                 | COMP-14, COMP-10, COMP-15                                 | BR-18                          |
| COMP-12 | Dashboard module   | Read models, notifications, briefing                                                                                         | none                        | CAP-9                                                                 | COMP-14, COMP-15                                          | NFR-1, NFR-21                  |
| COMP-13 | Operations module  | Health views, metadata lookups, suspension, audit trail                                                                      | none                        | CAP-11                                                                | COMP-3, COMP-15                                           | BR-28, FR-75                   |
| COMP-14 | Model gateway      | Single path to the reasoning service: metering, budgets, timeouts, redaction, provider portability                           | none                        | CAP-2, CAP-6, CAP-8, CAP-9                                            | none                                                      | NFR-16, FR-52                  |
| COMP-15 | Primary data store | Transactional storage with account isolation and time-partitioned events                                                     | none                        | CAP-1, CAP-6                                                          | none                                                      | NFR-8, NFR-17                  |
| COMP-16 | Secret vault       | Encrypted credential storage with distinct access identities                                                                 | none                        | CAP-4                                                                 | none                                                      | BR-19, NFR-7                   |

Notifications, the audit trail and model usage records have no entity in the definition; the dashboard, operations and model gateway modules store them (CR-1, CR-2, CR-3).

## Rule enforcement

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
| Time limit by watchdog; retry rule per AD-7                                                        | BR-8, BR-23         | COMP-8                    |
| No update path for finished runs and events                                                        | BR-9                | COMP-8, COMP-15           |
| Immutable configuration versions referenced by runs                                                | BR-10               | COMP-4, COMP-8            |
| Deletion pipelines for agents and accounts                                                         | BR-11, BR-24        | COMP-4, COMP-3            |
| Quota check and count in the transaction that creates the run                                      | BR-13               | COMP-8                    |
| Schedule evaluation in the schedule's timezone; missed window; schedule validation                 | BR-14, BR-15, BR-27 | COMP-7                    |
| Clarification limit counted per creation session                                                   | BR-16               | COMP-5                    |
| Read-only mode of the gateway for chat                                                             | BR-18               | COMP-10, COMP-11          |
| Credentials only in the vault and gateway; redaction elsewhere                                     | BR-19               | COMP-16, COMP-10, COMP-14 |
| Time-partitioned retention and session expiry                                                      | BR-20, BR-29        | COMP-15                   |
| Browsing sandbox without credential entry (release 2)                                              | BR-21               | COMP-9, COMP-10           |
| Output validation against the output format before a run completes                                 | BR-22               | COMP-9, COMP-8            |
| Metadata-only operator views                                                                       | BR-28               | COMP-13                   |

Reviewed against: 7c46060
