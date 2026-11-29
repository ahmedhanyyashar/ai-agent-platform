## Entities

Owner is the actor responsible for the entity's data. Rules that constrain entities are in the [business rules](business-rules.md) section.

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

## Relationships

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

## Invariants

- An entity owned by ACT-1 belongs to exactly one account (BR-1).
- A run references the configuration version that executed it (BR-10).
- A finished run, its events and result never change (BR-9).
- A draft has no existence as an agent (BR-17).

Reviewed against: 7c46060
