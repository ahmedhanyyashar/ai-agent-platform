Working name: Agent Platform. Its discovery inputs are stated as assumptions `A-n`, which are the working basis.

## Product

A web platform where a user describes a task in plain language and receives an agent that performs it across the user's connected apps, on demand or on a schedule. Every run is visible and controllable.

## Problem

Professionals repeat multi-app chores (collect information, summarize, file, notify). Existing automation products require workflow-building skill, which the target user lacks.

## Target users

Non-technical professionals and solo operators with recurring digital chores (A-1).

## Objectives

| ID    | Objective                                                          | Measure                                                                 | Target         | Assumes |
| ----- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | -------------- | ------- |
| OBJ-1 | A non-technical user gets a working agent from a plain description | First sessions that save an agent within 10 minutes                     | 60% or more    | A-1     |
| OBJ-2 | Agents run reliably without the user present                       | Share of scheduled runs started on time                                 | NFR-3          | A-8     |
| OBJ-3 | Users stay in control and can see what agents did                  | Runs with a complete event log; actions taken outside configured skills | NFR-15, NFR-20 | A-5     |
| OBJ-4 | Agents become habitual                                             | Users with a scheduled agent still running 4 weeks later                | 40% or more    | A-3     |
| OBJ-5 | Cost per completed run is sustainable                              | Average variable cost per completed run                                 | NFR-16         | A-15    |

## Scope

| In release 1                                                                                                                                   | Out (explicit)                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account, agent creation from description, agent management, app connections, scheduling, runs and results, agent chat, dashboard, usage limits | Teams and shared workspaces, agent sharing or marketplace, event or webhook triggers, native mobile apps, user-authored apps, paid plans and payments |
| Web browsing by agents is defined but ships in release 2                                                                                       |                                                                                                                                                       |

## Constraints

- Third-party app capabilities and terms bound what an agent can do.
- Model output is non-deterministic. The platform guarantees structure and permissions, not truth of content (A-6).
- No technology choice is made in this step.

## Assumptions

| ID   | Assumption                                                                                                                                                                            | Reason                                                              | Impact if wrong                         | Validated by |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------- | ------------ |
| A-1  | Primary users are non-technical professionals and solo operators                                                                                                                      | Matches the plain-language promise                                  | Interaction model and onboarding change | Discovery    |
| A-2  | One account is one person; no teams in release 1                                                                                                                                      | Keeps ownership rules simple                                        | Ownership and permissions model grows   | Discovery    |
| A-3  | One free plan with quotas on agents held and runs per month (P-7, P-8)                                                                                                                | Caps cost while habit forms                                         | Quota numbers and upgrade flow change   | Discovery    |
| A-4  | Initial app catalog: Gmail, Outlook, Google Calendar, Google Docs, Slack, Notion, GitHub, Reddit                                                                                      | Common chores involve mail, calendar, documents, chat, code, social | Priority of app additions changes       | Discovery    |
| A-5  | Saving an agent's reviewed configuration is the user's authorization for the actions its skills allow                                                                                 | Avoids per-run prompts in unattended runs                           | Per-run approval flow becomes necessary | Discovery    |
| A-6  | Result correctness is best effort; the platform guarantees structure and permissions only                                                                                             | Model output cannot be guaranteed                                   | Needs review or verification features   | Discovery    |
| A-7  | Schedules use the user's timezone, detected at sign-up and editable                                                                                                                   | Users think in local time                                           | Schedule semantics change               | Discovery    |
| A-8  | A run has a time limit (P-1)                                                                                                                                                          | Bounds cost and stuck runs                                          | Long-running task support needed        | Discovery    |
| A-9  | Run history is kept for a limited period (P-5)                                                                                                                                        | Balances usefulness and privacy                                     | Storage and compliance change           | Discovery    |
| A-10 | Release 1 interface is English only                                                                                                                                                   | Reduces scope                                                       | Localization work added                 | Discovery    |
| A-11 | The platform notifies in-app only; messages to external channels are actions of the agent                                                                                             | Notification channels are a separate capability                     | Notification capability added           | Discovery    |
| A-12 | Browsing agents never sign in to sites or enter payment details                                                                                                                       | Avoids credential handling risk                                     | Authenticated browsing design needed    | Discovery    |
| A-13 | Chat only reads from connected apps                                                                                                                                                   | Chat is conversational, not operational                             | Chat needs write-action controls        | Discovery    |
| A-14 | Initial scale: 10,000 users and 100,000 scheduled runs per day                                                                                                                        | Plausible first-year ceiling                                        | Quality targets and cost change         | Discovery    |
| A-15 | A cost ceiling per completed run (P-15) supports a viable paid plan                                                                                                                   | Placeholder for unit economics                                      | Pricing or run limits change            | Discovery    |
| A-16 | The product is web only, responsive down to 360 px wide                                                                                                                               | Smallest viable surface                                             | Native app requirements added           | Discovery    |
| A-17 | Users sign in through external identity providers; the platform stores no passwords                                                                                                   | Reduces credential risk                                             | Credential management scope added       | Discovery    |
| A-18 | Timing and list-size values (missed-run window, clarification limit, session retention, deletion deadline, retry count, dashboard windows and sizes, purge delay) are starting values | Rules need testable numbers before research exists                  | Thresholds change; structure does not   | Discovery    |
