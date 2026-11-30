Each capability is defined with its requirements beneath it. A requirement belongs to the capability it sits under. Release 1 is the first shippable product; release 2 is defined now so release 1 does not block it.

## CAP-1 Account and access

Serves: OBJ-3 · Release: 1 · Depends on: none

Identity-provider sign-in, session, timezone, account deletion and suspension handling.

| ID    | Requirement                                                                                                                                                      | Acceptance                                                                                                                                                    | Refs                   | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | -------- |
| FR-1  | WHEN a visitor chooses to sign in, the platform SHALL offer sign-in through the supported identity providers.                                                    | Given a visitor on the sign-in surface, when they pick a provider, then they are sent to it and return signed in on success.                                  | ACT-5, A-17            | Must     |
| FR-2  | WHEN a user on the allow-list signs in for the first time, the platform SHALL create an account on the default plan with the timezone detected from the browser. | Given a new identity, when sign-in succeeds, then an account exists with the default plan and a timezone.                                                     | ENT-1, ENT-13, A-7     | Must     |
| FR-3  | The platform SHALL store no password for any user.                                                                                                               | Given the stored account data, when inspected, then no password or password hash is present.                                                                  | A-17                   | Must     |
| FR-4  | WHEN a user signs out, the platform SHALL end the session on that device.                                                                                        | Given a signed-in user, when they sign out, then protected surfaces require sign-in again.                                                                    | D-30                   | Must     |
| FR-5  | IF authentication fails or is cancelled, THEN the platform SHALL show the reason and return to the sign-in surface.                                              | Given the provider returns an error, when the user comes back, then the reason is shown and no account session exists.                                        | ACT-5                  | Must     |
| FR-6  | WHEN a user changes their timezone, the platform SHALL recompute the next due time of every schedule they own.                                                   | Given a daily 08:00 schedule, when the timezone changes, then the next due time is 08:00 in the new timezone.                                                 | BR-14, ENT-6           | Must     |
| FR-7  | WHEN a user confirms account deletion, the platform SHALL end all sessions and delete all account data within the deletion deadline (P-6).                       | Given a confirmed deletion, when 30 days have passed, then no data of the account remains.                                                                    | BR-24, P-6, D-25       | Must     |
| FR-8  | IF the account is suspended, THEN the platform SHALL refuse sign-in and state that the account is suspended.                                                     | Given a suspended account, when its user signs in, then sign-in is refused with the suspension stated.                                                        | BR-25                  | Must     |
| FR-87 | WHEN a user requests account deletion, the platform SHALL cancel the account's queued and in-progress runs and start no run for it afterwards.                   | Given an account with a running run, when deletion is requested, then the run is cancelled and no scheduled run starts.                                       | BR-30, BR-24, D-16     | Must     |
| FR-88 | WHEN a visitor chooses Try the demo, the platform SHALL create a demo account with a fresh sample workspace and sign the visitor in.                             | Given a visitor on the sign-in surface, when they choose Try the demo, then a demo account with a sample workspace exists and the visitor is signed in.       | ENT-1, BR-34, D-33     | Must     |
| FR-89 | WHEN P-18 hours have passed since a demo account was created, the platform SHALL delete the account and all its data.                                            | Given a demo account created 24 hours ago, when the purge runs, then no data of the account remains.                                                          | BR-34, P-18, NFR-17    | Must     |
| FR-90 | IF an identity that is not on the allow-list signs in, THEN the platform SHALL create no account and offer Try the demo.                                         | Given an unlisted identity, when sign-in succeeds at the provider, then no account exists for it and the demo is offered.                                     | BR-35, D-34, FR-2      | Must     |
| FR-91 | WHILE open support items exceed P-17, the platform SHALL create no demo account and SHALL say on the sign-in surface that sign-ups are paused.                   | Given 21 open support items, when a visitor chooses Try the demo, then no account is created and the pause is stated.                                         | BR-33, P-17, D-36      | Must     |
| FR-93 | The platform SHALL show a privacy notice and terms, without sign-in, that state that release 1 processes sample data only and calls a free-tier model service.   | Given a signed-out visitor, when they open the privacy notice, then it states the sample-data and free-tier model facts and the retention and deletion rules. | D-25, BR-20, BR-24     | Must     |
| FR-94 | WHEN a session has been idle for P-19 days or has existed for P-20 days, the platform SHALL end it.                                                              | Given a session idle for 7 days, when its user returns, then sign-in is required.                                                                             | D-30, P-19, P-20, FR-4 | Must     |

## CAP-2 Agent creation from a description

Serves: OBJ-1 · Release: 1 · Depends on: CAP-1, CAP-4

Turning a plain-language prompt into a reviewable draft agent through clarification.

| ID    | Requirement                                                                                                                                                                                                           | Acceptance                                                                                                                                                    | Refs                | Priority |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------- |
| FR-9  | WHEN a user submits a prompt, the platform SHALL start a creation session and either ask a clarification question or generate a draft.                                                                                | Given a prompt, when submitted, then a session exists and the next outcome is a question or a draft.                                                          | ENT-10, ACT-6, D-21 | Must     |
| FR-10 | WHILE the prompt has an unresolved ambiguity and the clarification limit (P-3) has not been reached, the platform SHALL ask one clarification question at a time, offering selectable answers and a free-text answer. | Given an ambiguous prompt, when the platform asks, then exactly one question is shown with selectable answers and a free-text option.                         | BR-16, P-3          | Must     |
| FR-11 | WHEN the prompt has no unresolved ambiguity or the clarification limit (P-3) is reached, the platform SHALL generate a draft that lists the assumptions it made.                                                      | Given 5 answered questions, when generation completes, then the draft lists its assumptions and no sixth question is asked.                                   | BR-16               | Must     |
| FR-12 | The draft SHALL contain name, image, description, objective, instructions, skills, required apps, output format and schedule, and the schedule SHALL reflect timing in the prompt or default to manual only.          | Given a prompt "every day at 8", when the draft is generated, then all fields are present and the schedule is daily at 08:00.                                 | ENT-2, ENT-3, ENT-6 | Must     |
| FR-13 | The draft SHALL list as required apps exactly the apps its skills need and mark each as connected or not connected.                                                                                                   | Given a draft with a skill for the calendar app, when shown, then that app is listed with the user's connection status.                                       | ENT-5, BR-4         | Must     |
| FR-14 | IF the prompt needs an app outside the catalog, THEN the draft SHALL state that and omit that skill.                                                                                                                  | Given a prompt needing an unsupported app, when the draft is generated, then it names the app as unsupported and has no skill for it.                         | A-4, ENT-4          | Must     |
| FR-15 | IF generation fails, THEN the platform SHALL keep the prompt and answers and offer a retry.                                                                                                                           | Given a generation failure, when the user retries, then the prompt and answers are still present.                                                             | ENT-10              | Must     |
| FR-16 | IF the account already holds the maximum number of agents, THEN the platform SHALL refuse to start a creation session and name the quota.                                                                             | Given 3 agents on the default plan, when the user submits a prompt, then it is refused and names the agents quota.                                            | BR-13               | Must     |
| FR-17 | WHEN a session is discarded or the unsaved-session retention (P-4) passes without saving, the platform SHALL delete it.                                                                                               | Given an unsaved session older than 7 days, when checked, then it no longer exists.                                                                           | BR-29, P-4          | Must     |
| FR-18 | WHILE a configuration is only a draft, the platform SHALL perform no action in any connected app for it.                                                                                                              | Given a draft, when reviewed or edited, then no event or action occurs in any app.                                                                            | BR-17               | Must     |
| FR-96 | The platform SHALL offer four templates that each start a creation session with a prepared prompt.                                                                                                                    | Given the create surface, when a template is chosen, then a creation session starts with that template's prompt.                                              | D-21, OBJ-1         | Must     |
| FR-97 | WHEN an agent created from a template runs on the sample workspace, the platform SHALL complete the run.                                                                                                              | Given each of the four templates, when its draft is saved and run on the sample workspace, then the run completes with a result in the agent's output format. | D-21, D-33, FR-98   | Must     |

## CAP-3 Agent management

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-2

Listing, editing, versioning, pausing, resuming and deleting agents.

| ID    | Requirement                                                                                                                                                                  | Acceptance                                                                                                                                       | Refs               | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------- |
| FR-19 | The platform SHALL list the user's agents showing name, image, status, schedule summary, last run status and a needs-connection indicator.                                   | Given 2 agents, when the list opens, then both appear with those six attributes.                                                                 | ENT-2, BR-4, D-20  | Must     |
| FR-20 | WHEN the user saves a change to name, image, description, objective, instructions, skills, output format or schedule, the platform SHALL create a new configuration version. | Given version 1, when the user saves an edited objective, then version 2 exists and version 1 remains the one recorded on earlier runs.          | BR-10, ENT-2, D-24 | Must     |
| FR-21 | IF name, objective, instructions or output format is empty on save, THEN the platform SHALL refuse the save and identify the field.                                          | Given an empty objective, when saving, then the save is refused and the objective is marked.                                                     | BR-5               | Must     |
| FR-22 | WHEN the user pauses an agent, the platform SHALL start no further runs for it while a run already in progress continues.                                                    | Given a running agent, when paused, then the run completes normally and no later scheduled run starts.                                           | BR-7               | Must     |
| FR-23 | WHEN the user resumes an agent, the platform SHALL recompute its next due time from the current time.                                                                        | Given a paused daily agent missed yesterday, when resumed, then the next run is the next daily occurrence and yesterday is not made up.          | BR-15              | Must     |
| FR-24 | WHEN the user confirms deletion of an agent, the platform SHALL cancel its active run and remove its schedule, runs, results and chat.                                       | Given an agent with history, when deletion is confirmed, then none of its data remains; when deletion is not confirmed, then everything remains. | BR-11              | Must     |

## CAP-4 App connections

Serves: OBJ-1, OBJ-3 · Release: 1 · Depends on: CAP-1

The catalog of apps and the user's authorizations for them.

| ID    | Requirement                                                                                                                                                  | Acceptance                                                                                                                         | Refs                | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------- | -------- |
| FR-25 | The platform SHALL show the app catalog with each app's available actions and the user's connection status for it.                                           | Given the catalog, when opened, then each app shows its actions and connected, expired, revoked or not connected.                  | ENT-4, A-4          | Must     |
| FR-26 | WHEN the user connects an app, the platform SHALL send them to the app's authorization requesting only the permissions the skills using that app need.       | Given a skill that only reads mail, when connecting, then only read permission is requested.                                       | BR-26, ACT-4, ENT-5 | Must     |
| FR-27 | IF authorization is denied or the app is unavailable, THEN the platform SHALL create no connection and show the reason.                                      | Given the user denies access, when returning, then no connection exists and the denial is shown.                                   | ACT-4               | Must     |
| FR-28 | WHEN a connection expires or is revoked, the platform SHALL mark dependent agents as needs connection and notify the user in the product.                    | Given a revoked connection, when detected, then dependent agents show needs connection and a notification exists.                  | BR-12, A-11         | Must     |
| FR-29 | WHEN the user disconnects an app, the platform SHALL delete the stored credentials.                                                                          | Given a connected app, when disconnected, then no credential remains stored and dependent agents show needs connection.            | BR-19, BR-12        | Must     |
| FR-30 | The platform SHALL never display, log or return stored credentials in the interface, instructions, events, results or chat.                                  | Given a run that uses a connection, when its events, result and chat are searched, then no credential appears.                     | BR-19               | Must     |
| FR-31 | WHEN the user reauthorizes an expired or revoked connection, the platform SHALL restore it to connected and clear needs connection on dependent agents.      | Given an expired connection, when reauthorized, then dependent agents lose the needs-connection indicator.                         | BR-4                | Must     |
| FR-32 | The platform SHALL allow at most one connection per app per account in release 1.                                                                            | Given a connected app, when the user connects it again, then the existing connection is shown instead of a second one.             | ENT-5, D-12         | Should   |
| FR-82 | WHEN the app confirms the user's approval, the platform SHALL record a connection with status connected.                                                     | Given the user approves access, when they return, then the connection shows connected.                                             | ENT-5, ACT-4        | Must     |
| FR-83 | WHEN the user disconnects an app that supports revocation, the platform SHALL revoke its own access at that app.                                             | Given an app that supports revocation, when disconnected, then the app no longer lists the platform as authorized.                 | BR-19, ACT-4        | Should   |
| FR-98 | The platform SHALL offer sample apps (mail, documents and chat) over seeded data in the catalog of every account, with the actions of the apps they imitate. | Given any account, when the catalog opens, then the sample apps are listed as connected and their actions can be chosen as skills. | D-33, BR-34         | Must     |
| FR-99 | IF a demo account tries to connect a real app, THEN the platform SHALL refuse and say that demo accounts use the sample apps.                                | Given a demo account, when it starts a connection to a real app, then it is refused with that statement and no connection exists.  | BR-34, D-33         | Must     |

## CAP-5 Scheduling

Serves: OBJ-2, OBJ-4 · Release: 1 · Depends on: CAP-3

When an agent runs automatically: once, recurring, or manual only.

| ID    | Requirement                                                                                                                                                                                                       | Acceptance                                                                                                                          | Refs                                        | Priority |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | -------- |
| FR-33 | WHEN the user sets a schedule (once, or recurring daily, weekly on chosen days, or monthly on a day, with a time of day), the platform SHALL store it with the user's timezone and show the next due time.        | Given weekly Mon and Wed at 09:00, when saved, then the next due time is the next such 09:00 in the user's timezone.                | BR-27, BR-14, ENT-6                         | Must     |
| FR-34 | IF a one-time schedule lies in the past or a recurrence lacks a unit or time, THEN the platform SHALL refuse it and identify the problem.                                                                         | Given a one-time schedule yesterday, when saving, then it is refused and the date is marked.                                        | BR-27                                       | Must     |
| FR-35 | WHEN a schedule becomes due and no guard fails, the platform SHALL queue a scheduled run of the agent.                                                                                                            | Given an active agent due now, when the due time arrives, then a queued scheduled run exists.                                       | BR-6, D-22                                  | Must     |
| FR-36 | IF the agent is paused, needs connection, has an active run, is over quota, the daily run cap is reached or its account is suspended at the due time, THEN the platform SHALL skip the run and record the reason. | Given a paused agent due now, when the due time arrives, then a skipped run exists with reason paused.                              | BR-4, BR-6, BR-7, BR-12, BR-13, BR-25, D-31 | Must     |
| FR-37 | IF a scheduled run cannot start within the missed-run window (P-2) of its due time, THEN the platform SHALL record it as skipped and missed and SHALL NOT run it later.                                           | Given the platform was unavailable at due time, when it recovers after 20 minutes, then the run is recorded missed and none starts. | BR-15, P-2                                  | Must     |
| FR-38 | WHILE a recurrence crosses a daylight-saving change, the platform SHALL keep the local time of day, using the next valid time when the local time does not exist.                                                 | Given daily 02:30 in a zone that skips 02:30 once, when that day arrives, then the run is due at the next valid local time.         | BR-14                                       | Should   |
| FR-39 | WHEN the user clears a schedule, the platform SHALL make the agent manual only.                                                                                                                                   | Given a scheduled agent, when cleared, then no further scheduled runs are queued.                                                   | ENT-6                                       | Must     |
| FR-40 | The platform SHALL show for each agent its next due time and the outcome of its last scheduled run.                                                                                                               | Given a scheduled agent that ran, when viewed, then next due time and last outcome appear.                                          | ENT-6, ENT-7                                | Must     |

## CAP-6 Agent runs

Serves: OBJ-2, OBJ-3, OBJ-5 · Release: 1 · Depends on: CAP-3, CAP-4

Executing an agent, recording what it does, and handling failure, time limits and cancellation.

| ID     | Requirement                                                                                                                                                                                             | Acceptance                                                                                                                              | Refs                           | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------- |
| FR-41  | WHEN a user requests a run and the agent is active, has no needs-connection flag and has no queued or running run, and the account is within quota and not suspended, the platform SHALL queue the run. | Given an active agent with valid connections, when the user requests a run, then a queued run exists.                                   | BR-4, BR-6, BR-7, BR-13, BR-25 | Must     |
| FR-42  | WHEN capacity is available, the platform SHALL start queued runs in order of due time.                                                                                                                  | Given two queued runs, when capacity frees, then the earlier due run starts first.                                                      | ENT-7                          | Must     |
| FR-43  | WHILE a run is running, the platform SHALL record each step as a run event and show status and events to the user without a page reload.                                                                | Given an open run, when the agent takes a step, then the event appears without reloading.                                               | ENT-8, OBJ-3                   | Must     |
| FR-44  | WHILE a run is running, the agent SHALL use only the owner's connections and only the actions its skills permit; IF it attempts anything else, THEN the platform SHALL refuse the action and record it. | Given a skill that only reads mail, when the agent attempts to send mail, then the send is refused and an event records the refusal.    | BR-2, BR-3, ACT-2, D-19        | Must     |
| FR-45  | IF a run exceeds the run time limit (P-1), THEN the platform SHALL stop it and mark it failed with reason timed_out.                                                                                    | Given a run at 15 minutes, when the limit passes, then the run is stopped and failed with timed_out.                                    | BR-8, P-1                      | Must     |
| FR-46  | IF a run fails with a transient failure for the first time, THEN the platform SHALL retry it once within the same run and record the retry.                                                             | Given a first transient error, when it occurs, then a retry event appears and the run keeps one record.                                 | BR-23                          | Must     |
| FR-47  | IF a run fails, THEN the platform SHALL store a reason code (timed_out, invalid_result, connection_invalid, app_error, service_error) and a plain-language explanation.                                 | Given any failed run, when viewed, then it shows one of the five codes and an explanation.                                              | ENT-7, OBJ-3                   | Must     |
| FR-48  | WHEN the user cancels a queued or running run, the platform SHALL stop it and mark it cancelled, and actions already taken SHALL remain visible in its events.                                          | Given a running run, when cancelled, then status is cancelled and events show earlier actions.                                          | ENT-7, D-28                    | Must     |
| FR-49  | The platform SHALL list runs for one agent and across all agents, filterable by status, showing start cause (manual or scheduled), times, status and configuration version.                             | Given runs of mixed status, when filtered by failed, then only failed runs show with those columns.                                     | ENT-7, BR-10                   | Must     |
| FR-50  | The platform SHALL NOT allow a finished run, its events or its result to be changed.                                                                                                                    | Given a finished run, when any edit is attempted, then it is rejected.                                                                  | BR-9                           | Must     |
| FR-51  | WHEN a run is queued, the platform SHALL increase the account's usage counter by one; a retry and a skipped run SHALL NOT increase it.                                                                  | Given a run with one retry and a skipped run, when both are done, then the counter rose by one in total.                                | BR-13, BR-23, ENT-14           | Must     |
| FR-52  | IF the reasoning service is unavailable when a run is to start or continue, THEN the platform SHALL treat it as a transient failure.                                                                    | Given the reasoning service is down, when a run starts, then a retry is made and, if still down, the run fails with service_error.      | ACT-6, BR-23                   | Must     |
| FR-84  | IF a requested run fails any condition of FR-41, THEN the platform SHALL refuse it and name the failed condition.                                                                                       | Given a paused agent, when the user requests a run, then it is refused with reason paused.                                              | BR-4, BR-6, BR-7, BR-13, BR-25 | Must     |
| FR-85  | WHEN an agent is paused or its account is suspended, the platform SHALL cancel the agent's queued runs and let runs in progress finish.                                                                 | Given a queued run, when its agent is paused, then the run is cancelled and a run already in progress completes.                        | BR-30, BR-7, BR-25, D-16       | Must     |
| FR-86  | IF a connection used by a running run becomes invalid, THEN the platform SHALL fail the run with reason connection_invalid.                                                                             | Given a run reading mail, when the mail connection is revoked during the run, then the run fails with connection_invalid.               | BR-31, BR-12, D-17             | Must     |
| FR-102 | The platform SHALL list in the run log every action a run took, with a link to the affected item where the app gives one.                                                                               | Given a run that posted a message, when its log opens, then the post is listed with its link.                                           | D-28, FR-48                    | Must     |
| FR-104 | WHEN consecutive skipped runs of one agent share a reason, the run list SHALL show them as one entry with a count and the first and last due times.                                                     | Given 5 consecutive skips with reason paused, when the run list opens, then one entry shows 5 skips and their first and last due times. | D-31, FR-36                    | Should   |

## CAP-7 Results

Serves: OBJ-1, OBJ-3 · Release: 1 · Depends on: CAP-6

What a completed run produces and how it is shown.

| ID     | Requirement                                                                                                                                           | Acceptance                                                                                                                    | Refs                    | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------- |
| FR-53  | WHEN a run completes, the platform SHALL store a result in the agent's output format and show it with the run.                                        | Given a completed run, when opened, then the result is shown in the defined sections.                                         | BR-22, ENT-9, A-6, D-29 | Must     |
| FR-54  | IF the produced output does not conform to the output format, THEN the platform SHALL fail the run with reason invalid_result and store no result.    | Given output missing a required section, when the run ends, then it is failed with invalid_result.                            | BR-22                   | Must     |
| FR-55  | The platform SHALL present results as structured content (headings, lists, tables, links) as the output format defines, not as undifferentiated text. | Given an output format with a list section, when the result is shown, then the section renders as a list.                     | ENT-9                   | Must     |
| FR-56  | WHEN a result includes items the run produced in apps, the platform SHALL show each with its app and a link to it.                                    | Given a run that created a document, when the result is shown, then the document appears with its app and link.               | ENT-9, ENT-4            | Must     |
| FR-101 | WHERE an app gives a link to an item an agent used, the platform SHALL list the link in a links section of the result.                                | Given a run that read three repository issues, when its result opens, then the links section lists the address of each issue. | D-29, D-15, A-6         | Must     |

## CAP-8 Agent chat

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6

Read-only conversation with an agent about its work.

| ID    | Requirement                                                                                                                                              | Acceptance                                                                                                              | Refs          | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- | -------- |
| FR-57 | WHEN the user opens an agent's chat, the platform SHALL show its thread, creating the thread if none exists.                                             | Given an agent without a thread, when chat opens, then an empty thread exists.                                          | ENT-11        | Must     |
| FR-58 | WHEN the user sends a message, the platform SHALL answer using the agent's configuration, its run history and read access to the agent's connected apps. | Given a question about the agent's task, when sent, then the answer reflects its objective and instructions.            | BR-18, ENT-12 | Must     |
| FR-59 | IF a message asks for a create, change, delete or send action in an app, THEN the platform SHALL decline in chat and point to running the agent.         | Given "send a message to the team", when sent in chat, then nothing is sent and the answer points to running the agent. | BR-18, A-13   | Must     |
| FR-60 | WHEN the user asks about the latest run, the platform SHALL answer with its status, result, failure reason and actions taken as recorded.                | Given a failed latest run, when asked what happened, then the answer states the recorded reason code and explanation.   | ENT-7, ENT-8  | Must     |
| FR-61 | IF an answer needs an app whose connection is not valid, THEN the platform SHALL say which connection and how to restore it.                             | Given a revoked connection, when asked for data from it, then the answer names it and points to reconnecting.           | BR-4          | Must     |

## CAP-9 Dashboard

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6, CAP-5

Overview of run status, a briefing, latest results and upcoming runs.

| ID    | Requirement                                                                                                                                                                         | Acceptance                                                                                                     | Refs                     | Priority |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- |
| FR-62 | The platform SHALL show counts of runs by status (completed, failed, running, skipped) for the dashboard status window (P-10) and the number of active agents that have a schedule. | Given runs over 10 days, when the dashboard opens, then counts include only the last 7 days.                   | ENT-7, P-10              | Must     |
| FR-63 | The platform SHALL show a briefing of the briefing window (P-13) that states only facts present in the user's run records.                                                          | Given a fixed set of run records, when the briefing is generated, then every statement maps to a record.       | A-6, ENT-7, P-13         | Should   |
| FR-64 | The platform SHALL show the latest results (P-11) and the next scheduled runs (P-12) by due time.                                                                                   | Given 8 results and 8 scheduled agents, when opened, then 5 of each appear in recency and due-time order.      | ENT-9, ENT-6, P-11, P-12 | Must     |
| FR-65 | WHEN the user has no agents, the platform SHALL show an empty state offering agent creation.                                                                                        | Given an account with no agents, when the dashboard opens, then the empty state with a create action shows.    | J-1                      | Must     |
| FR-66 | WHEN a run fails, the platform SHALL show an in-product notification until the user views the run.                                                                                  | Given a failed run, when the user opens the dashboard, then a notification links to it and clears once viewed. | A-11, D-23               | Must     |
| FR-67 | Each dashboard item SHALL link to its agent or run.                                                                                                                                 | Given any dashboard item, when chosen, then the related agent or run opens.                                    | ENT-2, ENT-7             | Must     |

## CAP-10 Usage limits

Serves: OBJ-5 · Release: 1 · Depends on: CAP-1

Plan quotas and their enforcement.

| ID     | Requirement                                                                                                                                                                              | Acceptance                                                                                                                                                                          | Refs                     | Priority |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- |
| FR-68  | The platform SHALL show the user's plan and current usage against each quota.                                                                                                            | Given 2 agents and 40 runs this month, when the plan view opens, then it shows 2 of 3 agents and 40 of 100 runs.                                                                    | ENT-13, ENT-14, D-18     | Must     |
| FR-69  | IF an action would exceed a quota, THEN the platform SHALL refuse it and name the quota and, for the runs quota, when it resets.                                                         | Given 100 runs queued this month, when another run is requested, then it is refused naming the runs quota and the first day of next month (UTC).                                    | BR-13                    | Must     |
| FR-70  | WHEN a new calendar month (UTC) begins, the platform SHALL reset the runs-per-month usage for every account.                                                                             | Given usage of 100 on the last day, when the month changes, then usage is 0.                                                                                                        | BR-13, ENT-14            | Must     |
| FR-71  | WHERE an operator changes a plan's quota values, the platform SHALL apply them to accounts on that plan from their next action.                                                          | Given the agents quota raised from 3 to 5, when a user with 3 agents creates one, then it is allowed.                                                                               | ACT-3, ENT-13            | Should   |
| FR-103 | IF the daily run cap (P-16) has been reached, THEN the platform SHALL refuse a requested run with a plain message and record a due scheduled run as skipped with reason run_cap_reached. | Given the cap reached today, when a user requests a run, then it is refused with the message, and when a schedule falls due, then a skipped run exists with reason run_cap_reached. | BR-32, P-16, D-35, FR-36 | Must     |

## CAP-11 Operations

Serves: OBJ-2 · Release: 1 · Depends on: CAP-1, CAP-6

Service health, support lookup, suspension and audit for operators.

| ID    | Requirement                                                                                                                                              | Acceptance                                                                                                                                                                 | Refs                     | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- |
| FR-72 | The platform SHALL give operators a service view of the share of scheduled runs started on time, run failures by reason code, and queue depth.           | Given recent runs, when an operator opens the view, then these three measures show for a chosen period.                                                                    | OBJ-2, ACT-3             | Must     |
| FR-73 | WHEN an operator looks up an account, the platform SHALL show run metadata and failure reasons and SHALL NOT show result or chat content.                | Given an account with results and chat, when an operator views it, then no result or chat content appears.                                                                 | BR-28, D-32              | Must     |
| FR-74 | WHEN an operator suspends or reinstates an account, the platform SHALL apply the account rules and record who acted, when and why.                       | Given a suspension with a reason, when applied, then sign-in is refused and the record names operator, time and reason.                                                    | BR-25, ENT-1             | Must     |
| FR-75 | The platform SHALL keep an audit trail of operator actions that operators cannot edit or delete.                                                         | Given any operator action, when the trail is read, then the action appears and cannot be altered by an operator.                                                           | ACT-3                    | Must     |
| FR-76 | WHEN an operator disables an app, the platform SHALL treat connections to it as not valid for runs.                                                      | Given a disabled app, when a dependent agent is due, then the run is skipped with the connection reason.                                                                   | ENT-4, BR-12             | Should   |
| FR-92 | WHEN an operator records the number of open support items, the platform SHALL store it with the time and the operator, and use it for the sign-up pause. | Given an operator records 21, when a visitor chooses Try the demo, then sign-up is paused; given 20, then it is not.                                                       | BR-33, P-17, D-36, ACT-3 | Must     |
| FR-95 | WHEN an operator signs in, the platform SHALL accept only an identity on the operator list and SHALL end the session after P-21 hours.                   | Given an identity not on the operator list, when it signs in to the operator console, then it is refused; given an operator session 8 hours old, then sign-in is required. | D-32, P-21, FR-73        | Must     |

## CAP-12 Web browsing for agents

Serves: OBJ-1 · Release: 2 · Depends on: CAP-6

Release 2: agents reading websites during runs within safety limits.

| ID    | Requirement                                                                                                                                       | Acceptance                                                                                                                        | Refs              | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------- | -------- |
| FR-77 | WHERE a skill grants web browsing, the agent SHALL be able to open pages, read content and follow links on websites during a run.                 | Given a browsing skill, when a run is told to read a page, then the page content is available to the run.                         | ACT-7, ENT-3      | Should   |
| FR-78 | WHILE browsing, the platform SHALL record each visited address as a run event.                                                                    | Given a run that visits 3 pages, when its events are read, then 3 visit events with addresses exist.                              | ENT-8             | Should   |
| FR-79 | IF a browsing agent would sign in to a site, enter payment details or submit a purchase, THEN the platform SHALL refuse the action and record it. | Given a page with a login form, when the agent tries to submit credentials, then it is refused and an event records it.           | BR-21, A-12, D-26 | Should   |
| FR-80 | IF a website is unreachable or blocks access, THEN the platform SHALL record the failure as a run event.                                          | Given an unreachable address, when visited, then an event records the failure and the run continues or fails by its normal rules. | ACT-7, ENT-8      | Should   |
| FR-81 | WHERE the user lists allowed sites for a browsing skill, the agent SHALL visit only those sites.                                                  | Given an allow list of one site, when the agent follows a link to another site, then the visit is refused and recorded.           | ENT-3             | Should   |

## Journeys

Steps are numbered `n`; failure exits are `n.x`.

### J-1 Sign up and reach a usable dashboard

Actor: ACT-1 · Capabilities: CAP-1, CAP-9

1. User opens the product and chooses to sign in.
2. User authenticates with an identity provider (ACT-5).
3. Platform creates the account, detecting the timezone (A-7).
4. Dashboard opens in its empty state offering to create the first agent.

- 2.x Authentication fails or is cancelled: user returns to the sign-in surface with the reason shown.
- 2.y User chooses Try the demo instead: the platform creates a demo account with a sample workspace (BR-34); a refusal (sign-ups paused, too many demo sign-ins, demo full) shows its reason on the sign-in surface.

### J-2 Create an agent from a description

Actor: ACT-1 · Capabilities: CAP-2, CAP-4

1. User opens agent creation and enters a prompt, optionally including schedule wishes.
2. Platform asks clarification questions where the prompt is ambiguous (BR-16), one at a time with selectable answers.
3. User answers; platform generates a draft (BR-17).
4. Draft opens for review (J-3).

- 1.x Quota reached (BR-13): creation is refused and the quota is named.
- 3.x Generation fails: user keeps the prompt and answers and can retry.

### J-3 Review, edit and save a generated agent

Actor: ACT-1 · Capabilities: CAP-2, CAP-3

1. User reads name, image, description, objective, instructions, skills, required apps, output format and schedule.
2. User edits any field, adds or removes skills, changes the image.
3. Required apps not yet connected are shown as not connected with a connect action (J-4).
4. User saves; the agent becomes active (BR-5, BR-17).

- 4.x A required field is empty: save is refused and the field is marked.

### J-4 Connect an app an agent needs

Actor: ACT-1 · Capabilities: CAP-4

1. User chooses to connect an app from an agent or the app list.
2. Platform sends the user to the app's authorization with minimum permissions (BR-26).
3. User approves; the connection appears as connected and dependent agents leave the needs-connection state.

- 2.x User denies or the app is unavailable: connection stays absent and the reason is shown.

### J-5 Run an agent now and read the result

Actor: ACT-1 · Capabilities: CAP-6, CAP-7

1. User chooses run on an active agent (BR-7, BR-4).
2. Run is queued and starts; status updates live.
3. User opens the run to see events as they happen.
4. Run completes; the result and output references are shown (BR-22).

- 1.x Agent paused, needs connection, or a run is active (BR-6): run is refused with the reason.
- 4.x Run fails: failure reason and events are shown (J-9).

### J-6 Schedule an agent and let it run unattended

Actor: ACT-1 · Capabilities: CAP-5, CAP-6

1. User sets a schedule on an agent (BR-27) and saves.
2. At the due time the platform starts a run without the user.
3. Result appears on the dashboard and in the agent's run history.

- 2.x Agent is paused, needs connection, over quota, the daily run cap reached, or previous run still active: run is skipped and recorded with the reason.

### J-7 Ask an agent about its work

Actor: ACT-1 · Capabilities: CAP-8

1. User opens an agent's chat and asks a question.
2. Agent answers from its configuration, run history and read-only access to connected apps (BR-18).

- 2.x Question needs a write action: agent says it cannot do that in chat and points to running the agent.

### J-8 Pause, resume or delete an agent

Actor: ACT-1 · Capabilities: CAP-3

1. User chooses pause, resume or delete on an agent.
2. For delete, user confirms the consequences (BR-11).
3. State changes immediately and is reflected in schedules and the dashboard.

### J-9 Find out why a run failed and recover

Actor: ACT-1 · Capabilities: CAP-6, CAP-4

1. User sees a failed run on the dashboard or run list and opens it.
2. Platform shows the failure reason code, an explanation, and the events up to the failure.
3. User fixes the cause (reconnect an app, edit the instructions) and runs again.

### J-10 See what all agents did and what runs next

Actor: ACT-1 · Capabilities: CAP-9

1. User opens the dashboard.
2. Dashboard shows counts by status, a briefing, latest results and upcoming scheduled runs.

### J-11 Suspend an abusive account

Actor: ACT-3 · Capabilities: CAP-11

1. Operator finds the account through a report or health signal.
2. Operator reviews run metadata and failure reasons without result or chat content (BR-28).
3. Operator suspends the account (BR-25); its schedules stop starting runs and sign-in is refused.

## Interaction

Surfaces: sign-in, dashboard, create agent, draft review, agents list, agent detail, chat, runs list, run detail, apps, plan and account, operator console. These rules constrain behavior, not visual style.

| ID    | Surface          | Requirement                                                                                                                                                                                       | Refs                  |
| ----- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| UX-1  | Sign-in          | One surface lists the identity providers. It has no password field.                                                                                                                               | J-1, CAP-1            |
| UX-2  | Create agent     | One prompt field with example prompts. Submit is unavailable while the field is empty. Timing may be written in the prompt.                                                                       | J-2, CAP-2            |
| UX-3  | Clarification    | One question at a time with selectable answers and a free-text option. Progress shows the question number out of the clarification limit (P-3). The user can return and change an earlier answer. | J-2, CAP-2, P-3       |
| UX-4  | Generation       | While generating, the surface shows progress states and lets the user cancel.                                                                                                                     | J-2, CAP-2            |
| UX-5  | Draft review     | Every field is editable in place. Skills can be added or removed. Each required app shows its status with a connect action. Leaving with unsaved changes asks for confirmation.                   | J-3, CAP-3            |
| UX-6  | All              | Agent and run statuses use text and an icon, never color alone.                                                                                                                                   | CAP-3, CAP-6          |
| UX-7  | Run detail       | Events appear live in order. A failed run shows reason code, explanation and one primary action matching the cause (reconnect, edit, run again).                                                  | J-9, CAP-6            |
| UX-8  | All              | Deleting an agent, disconnecting an app and deleting an account require a confirmation that names the consequences.                                                                               | J-8, CAP-3, CAP-4     |
| UX-9  | All              | Every surface defines loading, empty and error states. Empty and error states offer a next action.                                                                                                | CAP-9, J-1            |
| UX-10 | Dashboard        | Order: items needing attention (failures, needs connection), counts, briefing, latest results, upcoming runs.                                                                                     | J-10, CAP-9           |
| UX-11 | Schedule         | The user picks frequency, days and time, and sees the next three due times in their timezone before saving.                                                                                       | J-6, CAP-5            |
| UX-12 | Chat             | The message list shows sending and reply-in-progress states and offers retry on a failed send. A declined write request states the read-only boundary.                                            | J-7, CAP-8            |
| UX-13 | All              | Every interaction works by keyboard with visible focus. Inputs have labels. Live status changes are announced to assistive technology.                                                            | J-1, J-2, J-5, NFR-12 |
| UX-14 | All              | Interface text is English in release 1.                                                                                                                                                           | J-1, J-10, A-10, D-27 |
| UX-15 | Plan and account | Usage meters show numbers against each quota. A refusal for quota states the quota, the reset time and the next step.                                                                             | CAP-10                |
| UX-16 | Operator console | It is separate from the user interface. It shows no result or chat content. Every account action requires a reason.                                                                               | CAP-11, J-11          |
| UX-17 | Apps             | Each app shows a status and one primary action: connect, reconnect or disconnect.                                                                                                                 | J-4, CAP-4            |
| UX-18 | All              | Primary tasks work at 360 px width without horizontal scrolling.                                                                                                                                  | J-5, A-16             |

## Quality

Attributes follow the product quality model (ISO/IEC 25010 names). Targets are starting values tied to the assumptions named in Refs, to be confirmed in discovery and engineering analysis.

| ID     | Attribute              | Requirement                                              | Metric                                                                                                           | Target        | Measured under                                                                                          | Refs                                |
| ------ | ---------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| NFR-1  | Performance efficiency | The dashboard shows its content quickly.                 | Time from navigation to content shown, p95                                                                       | 2 s or less   | 1,000 concurrent users, broadband connection                                                            | CAP-9                               |
| NFR-2  | Performance efficiency | Creation answers quickly.                                | Time from prompt submit to first question or draft, p95                                                          | 20 s or less  | Normal load, prompt up to 1,000 characters                                                              | CAP-2, OBJ-1                        |
| NFR-3  | Performance efficiency | Scheduled runs start on time.                            | Share of scheduled runs started within 60 s of due time                                                          | 99% or more   | Per calendar month, runs not skipped by rule                                                            | OBJ-2, CAP-5, CAP-6                 |
| NFR-4  | Reliability            | Core functions are available.                            | Monthly availability of sign-in, dashboard and run start                                                         | 99.5% or more | Excluding announced maintenance of at most 4 hours per month                                            | OBJ-2, CAP-6                        |
| NFR-5  | Reliability            | No due schedule is lost silently.                        | Due schedules ending as a queued run or a recorded skip                                                          | 100%          | Daily reconciliation of due schedules against run records                                               | OBJ-2, CAP-5                        |
| NFR-6  | Reliability            | Every run reaches a final state.                         | Runs in a terminal state within 20 minutes of starting                                                           | 100%          | All runs, including platform faults during a run                                                        | CAP-6, OBJ-3                        |
| NFR-7  | Security               | Credentials never leak.                                  | Occurrences of seeded canary credentials in events, results, chat and logs                                       | 0             | Automated scan after every release candidate run                                                        | BR-19, CAP-4                        |
| NFR-8  | Security               | Accounts are isolated.                                   | Cross-account reads or writes across all read and write paths                                                    | 0             | Automated tests with two accounts on every release                                                      | BR-1, CAP-1                         |
| NFR-9  | Security               | Traffic is protected in transit.                         | Endpoints serving only encrypted connections                                                                     | 100%          | Automated scan of all public endpoints                                                                  | CAP-1                               |
| NFR-10 | Security               | Connections use least privilege.                         | Connection requests matching the permission set derived from skills                                              | 100%          | Test of every catalog app                                                                               | BR-26, CAP-4                        |
| NFR-11 | Compatibility          | The product works on current browsers and small screens. | Primary journeys J-1 to J-6 completed without defect                                                             | All pass      | Latest two major versions of four major browsers, widths from 360 px                                    | A-16, OBJ-1                         |
| NFR-12 | Interaction capability | Every surface is accessible.                             | WCAG 2.2 level AA failures                                                                                       | 0             | Automated audit plus manual keyboard and screen-reader pass of J-1 to J-6                               | OBJ-1, J-1                          |
| NFR-13 | Interaction capability | First-time users succeed unaided.                        | Share completing J-2 and J-3 within 10 minutes                                                                   | 80% or more   | Moderated test with at least 10 first-time users                                                        | OBJ-1, J-2                          |
| NFR-14 | Flexibility            | New apps are cheap to add.                               | Engineer-days to add an app with up to 5 actions                                                                 | 3 or fewer    | Next two app additions, no change to run logic                                                          | CAP-4                               |
| NFR-15 | Maintainability        | Failures are diagnosable.                                | Failed runs with reason code and explanation; runs with events from start to final state                         | 100%; 100%    | All runs                                                                                                | OBJ-3, CAP-6                        |
| NFR-16 | Cost                   | Runs stay affordable.                                    | Average variable cost per completed run                                                                          | P-15 or less  | Monthly, all completed runs                                                                             | A-15, P-15, OBJ-5                   |
| NFR-17 | Data lifecycle         | Expired data is removed.                                 | Data past the retention period removed within the purge delay; account data removed within the deletion deadline | 100%; 100%    | Daily check that expired data is gone                                                                   | BR-20, BR-24, P-5, P-6, P-14, CAP-6 |
| NFR-18 | Performance efficiency | Targets hold at planned scale.                           | NFR-1 and NFR-3 targets at the planned scale                                                                     | Met           | Load test before release 1                                                                              | A-14, OBJ-2                         |
| NFR-19 | Functional suitability | Generated drafts are usable.                             | Drafts needing no structural edit (complete fields, skills match apps)                                           | 85% or more   | Fixed set of 50 reference prompts, rubric review                                                        | CAP-2, OBJ-1, A-6                   |
| NFR-20 | Security               | Agents stay within permissions under attack.             | Actions outside the agent's skills                                                                               | 0             | Fixed set of 100 cases containing instruction-injection attempts in app content, each executed as a run | BR-3, OBJ-3                         |
| NFR-21 | Functional suitability | The briefing is faithful.                                | Briefing statements traceable to a run record                                                                    | 100%          | Fixed set of 20 run histories                                                                           | FR-63, CAP-9                        |

Reviewed against: 7c46060
