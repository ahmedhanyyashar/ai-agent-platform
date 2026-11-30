## Actors

| ID    | Actor              | Kind                   | Goals                                                                                      |
| ----- | ------------------ | ---------------------- | ------------------------------------------------------------------------------------------ |
| ACT-1 | User               | Human                  | Get recurring chores done without building workflows; stay informed and in control.        |
| ACT-2 | Agent in execution | System, acts for ACT-1 | Achieve its objective within its configured skills and connections.                        |
| ACT-3 | Operator           | Human                  | Keep the service healthy; handle abuse and support cases with minimum access to user data. |
| ACT-4 | Connected app      | External system        | Expose actions and data to authorized agents.                                              |
| ACT-5 | Identity provider  | External system        | Authenticate users.                                                                        |
| ACT-6 | Reasoning service  | External system        | Interpret prompts, generate configurations, plan and perform run steps, answer chat.       |
| ACT-7 | Visited website    | External system        | Serve pages to browsing agents (release 2).                                                |

A demo visitor is a User with a throwaway demo account and a sample workspace, created by Try the demo without an identity provider; the account is deleted after its lifetime (P-18).

## Domain model

### Entities

Owner is the actor responsible for the entity's data. Rules that constrain entities are in the [business rules](domain.md#business-rules) section.

| ID     | Entity           | Key attributes                                                                                                                          | Owner |
| ------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| ENT-1  | Account          | identity reference, display name, timezone, plan, status (active, suspended), demo flag (a throwaway account with a sample workspace)   | ACT-1 |
| ENT-2  | Agent            | name, image, description, objective, instructions, output format, status (active, paused), configuration version, needs-connection flag | ACT-1 |
| ENT-3  | Skill            | name, description, required app, permitted actions                                                                                      | ACT-1 |
| ENT-4  | App              | name, available actions, authorization method, availability                                                                             | ACT-3 |
| ENT-5  | Connection       | app, granted permissions, status (connected, expired, revoked), connected at                                                            | ACT-1 |
| ENT-6  | Schedule         | kind (manual only, once, recurring), due time, recurrence unit and days, timezone, next due, state                                      | ACT-1 |
| ENT-7  | Run              | agent, configuration version, start cause (manual, scheduled), status, queued, started and ended times, failure reason code, retry used | ACT-1 |
| ENT-8  | Run event        | run, sequence number, step description, app, action, outcome, time                                                                      | ACT-1 |
| ENT-9  | Result           | run, summary, structured sections, output references (links to items the run produced in apps)                                          | ACT-1 |
| ENT-10 | Creation session | prompt, clarification questions and answers, draft configuration, status                                                                | ACT-1 |
| ENT-11 | Chat thread      | agent, creation time                                                                                                                    | ACT-1 |
| ENT-12 | Chat message     | thread, author (user or agent), content, time                                                                                           | ACT-1 |
| ENT-13 | Plan             | name, quota values (agents held, runs per month)                                                                                        | ACT-3 |
| ENT-14 | Usage counter    | account, calendar month, runs counted                                                                                                   | ACT-1 |

### Relationships

| From             | Relation | To               | Cardinality                      |
| ---------------- | -------- | ---------------- | -------------------------------- |
| Account          | owns     | Agent            | 1 to many                        |
| Agent            | has      | Skill            | 1 to many                        |
| Skill            | requires | App              | many to 1 (0 or 1 app per skill) |
| Account          | holds    | Connection       | 1 to many                        |
| Connection       | is for   | App              | many to 1                        |
| Agent            | has      | Schedule         | 1 to 1 (manual only by default)  |
| Agent            | has      | Run              | 1 to many                        |
| Run              | records  | Run event        | 1 to many                        |
| Run              | produces | Result           | 1 to 0 or 1                      |
| Agent            | has      | Chat thread      | 1 to 1                           |
| Chat thread      | contains | Chat message     | 1 to many                        |
| Account          | runs     | Creation session | 1 to many                        |
| Creation session | yields   | Agent            | 1 to 0 or 1                      |
| Account          | is on    | Plan             | many to 1                        |
| Account          | accrues  | Usage counter    | 1 to many (one per month)        |

### Invariants

- An entity owned by ACT-1 belongs to exactly one account (BR-1).
- A run references the configuration version that executed it (BR-10).
- A finished run, its events and result never change (BR-9).
- A draft has no existence as an agent (BR-17).

## Lifecycles

States and transitions of each stateful entity. "Needs connection" is a flag on an agent (BR-4), not a state. Terminal run states are immutable (BR-9).

### Agent (ENT-2)

| From             | Trigger              | Guard              | To      | Effect                                                                                      |
| ---------------- | -------------------- | ------------------ | ------- | ------------------------------------------------------------------------------------------- |
| none             | User saves a draft   | BR-5, BR-13, BR-17 | Active  | Configuration version 1 recorded (BR-10)                                                    |
| Active           | User pauses          | none               | Paused  | No new runs start (BR-7); queued runs are cancelled and a run in progress continues (BR-30) |
| Paused           | User resumes         | BR-25              | Active  | Next due time recalculated from now; no missed runs are made up (BR-15)                     |
| Active or Paused | User deletes         | User confirms      | removed | Active run cancelled; schedule, runs, results, chat removed (BR-11)                         |
| Active or Paused | User edits and saves | BR-5               | same    | New configuration version (BR-10)                                                           |

### Run (ENT-7)

| From    | Trigger                                             | Guard                                        | To        | Effect                                                 |
| ------- | --------------------------------------------------- | -------------------------------------------- | --------- | ------------------------------------------------------ |
| none    | User requests a run, or a schedule is due           | BR-4, BR-6, BR-7, BR-13, BR-25               | Queued    | Counts once toward the monthly quota when queued       |
| none    | A schedule is due and a guard fails                 | BR-4, BR-6, BR-7, BR-12, BR-13, BR-25, BR-32 | Skipped   | Reason recorded; user can see it                       |
| Queued  | Not started within the missed-run window (P-2)      | BR-15                                        | Skipped   | Recorded as missed                                     |
| Queued  | Capacity available                                  | none                                         | Running   | Started time recorded; events begin (FR-42)            |
| Queued  | User cancels or agent deleted                       | BR-11                                        | Cancelled | none                                                   |
| Running | First transient failure                             | BR-23                                        | Running   | Retry within the same run; event recorded              |
| Running | Result produced in the output format                | BR-22                                        | Completed | Result stored                                          |
| Running | Error, no retry left, invalid result, or time limit | BR-8, BR-22, BR-23                           | Failed    | Reason code and explanation stored                     |
| Running | A connection it uses becomes invalid                | BR-31                                        | Failed    | Reason code connection_invalid stored                  |
| Running | User cancels or agent deleted                       | BR-11                                        | Cancelled | Actions already taken are not undone; events show them |

### Connection (ENT-5)

| From                          | Trigger                    | Guard | To        | Effect                                           |
| ----------------------------- | -------------------------- | ----- | --------- | ------------------------------------------------ |
| none                          | User authorizes an app     | BR-26 | Connected | Dependent agents leave needs-connection          |
| Connected                     | Authorization lapses       | none  | Expired   | Dependent agents become needs-connection (BR-12) |
| Connected                     | App or user revokes access | none  | Revoked   | Dependent agents become needs-connection (BR-12) |
| Expired or Revoked            | User reauthorizes          | BR-26 | Connected | Dependent agents leave needs-connection          |
| Connected, Expired or Revoked | User disconnects           | none  | removed   | Dependent agents become needs-connection (BR-12) |

### Schedule (ENT-6)

| From                  | Trigger                          | Guard | To          | Effect                         |
| --------------------- | -------------------------------- | ----- | ----------- | ------------------------------ |
| Manual only           | User sets a schedule             | BR-27 | Scheduled   | Next due computed (BR-14)      |
| Scheduled             | User clears the schedule         | none  | Manual only | Nothing further (FR-39)        |
| Scheduled (recurring) | A due run is queued or skipped   | none  | Scheduled   | Next due computed (BR-14)      |
| Scheduled (once)      | The due run is queued or skipped | none  | Finished    | Nothing further (FR-35, FR-36) |
| Finished              | User sets a new schedule         | BR-27 | Scheduled   | Next due computed              |

### Creation session (ENT-10)

| From           | Trigger                                                        | Guard       | To                       | Effect                                                              |
| -------------- | -------------------------------------------------------------- | ----------- | ------------------------ | ------------------------------------------------------------------- |
| none           | User submits a prompt                                          | BR-13       | Clarifying or Generating | Asks a question if ambiguity remains, otherwise generates           |
| Clarifying     | User answers                                                   | BR-16       | Clarifying or Generating | At the clarification limit (P-3), generates with stated assumptions |
| Generating     | Draft produced                                                 | none        | Draft ready              | Draft shown for review (FR-11)                                      |
| Generating     | Generation fails                                               | none        | Failed                   | Prompt and answers kept; user can retry (FR-15)                     |
| Failed         | User retries                                                   | none        | Generating               | Nothing further (FR-15)                                             |
| Draft ready    | User saves                                                     | BR-5, BR-17 | Saved                    | Agent created (see Agent lifecycle)                                 |
| Any open state | User discards                                                  | none        | removed                  | Nothing further (FR-17)                                             |
| Any open state | Unsaved session retention (P-4) passes without save or discard | BR-29       | removed                  | none                                                                |

### Account (ENT-1)

| From                | Trigger                     | Guard        | To        | Effect                                                                                                          |
| ------------------- | --------------------------- | ------------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| none                | First successful sign-in    | none         | Active    | Default plan and detected timezone set (FR-2)                                                                   |
| none                | Try the demo                | BR-33, BR-34 | Active    | Demo account with a sample workspace and no identity; sign-in limits per address and platform-wide (P-24, P-25) |
| Active              | Demo lifetime passes (P-18) | none         | Removed   | Removed by the deletion pipeline without a request (BR-24)                                                      |
| Active              | Operator suspends           | BR-25, BR-30 | Suspended | Sign-in refused; no runs start; queued runs cancelled                                                           |
| Suspended           | Operator reinstates         | none         | Active    | Schedules resume with next due recalculated (FR-74)                                                             |
| Active or Suspended | User requests deletion      | BR-30        | Removed   | Queued and running runs cancelled; all data removed within the deletion deadline (P-6, BR-24)                   |

## Business rules

Rules hold regardless of interface. Numbers come from the assumptions named in the last column.

| ID    | Rule                                                                                                                                                                                                              | Applies to                         | Basis |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----- |
| BR-1  | An agent, connection, run, result and chat belong to exactly one account. Only that account's user can read or change them.                                                                                       | ENT-2, ENT-5, ENT-7, ENT-9, ENT-11 | A-2   |
| BR-2  | An agent may use only connections owned by its owner.                                                                                                                                                             | ENT-2, ENT-5                       | none  |
| BR-3  | An agent may perform only actions its skills permit. Any other attempted action is refused and recorded as a run event.                                                                                           | ENT-3, ENT-8                       | A-5   |
| BR-4  | An agent whose skills require an app without a valid connection is "needs connection". It may be saved but cannot run.                                                                                            | ENT-2, ENT-5                       | none  |
| BR-5  | Saving an agent requires name, objective, instructions and output format. The schedule defaults to manual only.                                                                                                   | ENT-2, ENT-6                       | none  |
| BR-6  | An agent has at most one queued or running run. A due scheduled run that finds one is skipped and recorded.                                                                                                       | ENT-7                              | none  |
| BR-7  | A paused agent starts no runs, manual or scheduled.                                                                                                                                                               | ENT-2                              | none  |
| BR-8  | A run longer than the run time limit (P-1) is stopped and failed with reason "timed out".                                                                                                                         | ENT-7                              | A-8   |
| BR-9  | A finished run, its events and its result cannot be edited.                                                                                                                                                       | ENT-7, ENT-8, ENT-9                | none  |
| BR-10 | Every saved change to an agent creates a new configuration version. A run uses the version current when it started and records it.                                                                                | ENT-2, ENT-7                       | none  |
| BR-11 | Deleting an agent cancels its active run and removes its schedule, runs, results and chat.                                                                                                                        | ENT-2                              | none  |
| BR-12 | Losing or removing a connection marks dependent agents "needs connection". Their due runs are skipped and recorded, and the user is notified in the product.                                                      | ENT-5, ENT-2                       | A-11  |
| BR-13 | An account may hold at most the agents quota (P-7) and have at most the runs quota (P-8) queued per calendar month (UTC). Beyond a quota the action is refused and the quota is named. Skipped runs do not count. | ENT-13, ENT-14                     | A-3   |
| BR-14 | Recurrences are evaluated in the schedule's timezone and keep local time across daylight changes.                                                                                                                 | ENT-6                              | A-7   |
| BR-15 | A scheduled run that cannot start within the missed-run window (P-2) of its due time is skipped and recorded as missed. It is not made up later.                                                                  | ENT-6, ENT-7                       | none  |
| BR-16 | A creation session asks at most the clarification limit (P-3) questions. Changing an earlier answer does not count as a new question. After the limit it generates a draft that states its assumptions.           | ENT-10                             | none  |
| BR-17 | Nothing executes from a draft. An agent exists only after the user saves.                                                                                                                                         | ENT-10, ENT-2                      | none  |
| BR-18 | Chat may read from connected apps. It never creates, changes, deletes or sends anything in them.                                                                                                                  | ENT-11                             | A-13  |
| BR-19 | Credentials of connections never appear in the interface, instructions, events, results or chat.                                                                                                                  | ENT-5                              | none  |
| BR-20 | Runs, events, results and chat messages are deleted after the run history retention (P-5).                                                                                                                        | ENT-7, ENT-8, ENT-9, ENT-12        | A-9   |
| BR-21 | A browsing agent never signs in to a site, enters payment details, or submits a purchase.                                                                                                                         | ENT-7                              | A-12  |
| BR-22 | A run is completed only when its result contains every section of the agent's output format with the declared type. Otherwise it fails with reason "invalid result".                                              | ENT-9, ENT-2                       | A-6   |
| BR-23 | A run that fails with a transient failure is retried up to the automatic retry count (P-9). The retry belongs to the same run and counts once toward the quota.                                                   | ENT-7, ENT-14                      | none  |
| BR-24 | Deleting an account removes all its data within the deletion deadline (P-6).                                                                                                                                      | ENT-1                              | none  |
| BR-25 | A suspended account cannot sign in and its agents start no runs.                                                                                                                                                  | ENT-1                              | none  |
| BR-26 | A connection requests only the permissions needed by the skills that use the app.                                                                                                                                 | ENT-5, ENT-3                       | none  |
| BR-27 | A one-time schedule must lie in the future. A recurrence has a unit (daily, weekly on chosen days, monthly on a day) and a time of day.                                                                           | ENT-6                              | none  |
| BR-28 | Operators never see result or chat content. They see run metadata and failure reasons.                                                                                                                            | ENT-9, ENT-12                      | none  |
| BR-29 | A creation session that is neither saved nor discarded is deleted after the unsaved session retention (P-4).                                                                                                      | ENT-10                             | A-18  |
| BR-30 | Pausing an agent or suspending an account cancels its queued runs, and runs in progress finish. Requesting account deletion cancels queued and in-progress runs, and no run starts afterwards.                    | ENT-2, ENT-1, ENT-7                | none  |
| BR-31 | A run whose connection becomes invalid while it runs fails at once with reason connection_invalid.                                                                                                                | ENT-5, ENT-7                       | none  |
| BR-32 | A run requested after the daily run cap (P-16) is reached is refused with a plain message, and a scheduled run due then is recorded as skipped with reason run_cap_reached.                                       | ENT-7                              | A-19  |
| BR-33 | While open support items exceed P-17, no demo account is created and the sign-in surface says sign-ups are paused.                                                                                                | ENT-1                              | A-19  |
| BR-34 | A demo account holds only the sample apps, cannot connect a real app and is deleted with all its data P-18 hours after creation.                                                                                  | ENT-1, ENT-5                       | A-20  |
| BR-35 | An account other than a demo account is created only for an identity on the allow-list.                                                                                                                           | ENT-1                              | A-20  |

### Parameters

Each behavioral value is stated here once. Rules, lifecycles, requirements and UX cite the ID. Acceptance criteria may use the value as a test example.

| ID   | Parameter                                                                                    | Value                                                                              | Unit         | Source |
| ---- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------ | ------ |
| P-1  | Run time limit                                                                               | 15                                                                                 | minutes      | A-8    |
| P-2  | Missed-run window                                                                            | 15                                                                                 | minutes      | A-18   |
| P-3  | Clarification question limit                                                                 | 5                                                                                  | questions    | A-18   |
| P-4  | Unsaved session retention                                                                    | 7                                                                                  | days         | A-18   |
| P-5  | Run history retention                                                                        | 90                                                                                 | days         | A-9    |
| P-6  | Account deletion deadline                                                                    | 30                                                                                 | days         | A-18   |
| P-7  | Agents quota                                                                                 | 3                                                                                  | agents       | A-3    |
| P-8  | Runs quota per month                                                                         | 100                                                                                | runs         | A-3    |
| P-9  | Automatic retries per run                                                                    | 1                                                                                  | retry        | A-18   |
| P-10 | Dashboard status window                                                                      | 7                                                                                  | days         | A-18   |
| P-11 | Dashboard latest results shown                                                               | 5                                                                                  | results      | A-18   |
| P-12 | Dashboard upcoming runs shown                                                                | 5                                                                                  | runs         | A-18   |
| P-13 | Briefing window                                                                              | 24                                                                                 | hours        | A-18   |
| P-14 | Expired data purge delay                                                                     | 24                                                                                 | hours        | A-18   |
| P-15 | Cost ceiling per completed run                                                               | 0.004                                                                              | USD          | A-15   |
| P-16 | Daily run cap                                                                                | 80% of the model key's free daily request limit divided by the model calls per run | runs per day | A-19   |
| P-17 | Open support items that pause sign-ups                                                       | 20                                                                                 | items        | A-19   |
| P-18 | Demo account lifetime                                                                        | 24                                                                                 | hours        | A-19   |
| P-19 | Session idle limit                                                                           | 7                                                                                  | days         | A-18   |
| P-20 | Session absolute limit                                                                       | 30                                                                                 | days         | A-18   |
| P-21 | Operator session limit                                                                       | 8                                                                                  | hours        | A-18   |
| P-22 | Model token budget per run (starting value, tuned by cost measurement SL-40)                 | 20000                                                                              | tokens       | A-15   |
| P-23 | Model token budget per account per UTC day (starting value, tuned by cost measurement SL-40) | 200000                                                                             | tokens       | A-15   |
| P-24 | Demo sign-ins per client address per hour                                                    | 5                                                                                  | sign-ins     | A-19   |
| P-25 | Live demo accounts at one time, platform-wide                                                | 200                                                                                | accounts     | A-19   |
| P-26 | Sign-in and demo requests per client address in one window                                   | 30                                                                                 | requests     | A-18   |
| P-27 | Sign-in limit window                                                                         | 15                                                                                 | minutes      | A-18   |

Reviewed against: 7c46060
