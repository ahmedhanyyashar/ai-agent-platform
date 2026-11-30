Each capability is defined with its requirements beneath it. A requirement belongs to the capability it sits under. Release 1 is the first shippable product; release 2 is defined now so release 1 does not block it.

## CAP-1 Account and access

Serves: OBJ-3 · Release: 1 · Depends on: none

Identity-provider sign-in, session, timezone, account deletion and suspension handling.

| ID    | Requirement                                                                                                                                                      | Acceptance                                                                                                                                                    | Method        | Refs                   | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------------------- | -------- |
| FR-1  | WHEN a visitor chooses to sign in, the platform SHALL offer sign-in through the supported identity providers.                                                    | Given a visitor on the sign-in surface, when they pick a provider, then they are sent to it and return signed in on success.                                  | test          | ACT-5, A-17            | Must     |
| FR-2  | WHEN a user on the allow-list signs in for the first time, the platform SHALL create an account on the default plan with the timezone detected from the browser. | Given a new identity, when sign-in succeeds, then an account exists with the default plan and a timezone.                                                     | test          | ENT-1, ENT-13, A-7     | Must     |
| FR-3  | The platform SHALL store no password for any user.                                                                                                               | Given the stored account data, when inspected, then no password or password hash is present.                                                                  | inspection    | A-17                   | Must     |
| FR-4  | WHEN a user signs out, the platform SHALL end the session on that device.                                                                                        | Given a signed-in user, when they sign out, then protected surfaces require sign-in again.                                                                    | test          | D-30                   | Must     |
| FR-5  | IF authentication fails or is cancelled, THEN the platform SHALL show the reason and return to the sign-in surface.                                              | Given the provider returns an error, when the user comes back, then the reason is shown and no account session exists.                                        | demonstration | ACT-5                  | Must     |
| FR-6  | WHEN a user changes their timezone, the platform SHALL recompute the next due time of every schedule they own.                                                   | Given a daily 08:00 schedule, when the timezone changes, then the next due time is 08:00 in the new timezone.                                                 | test          | BR-14, ENT-6           | Must     |
| FR-7  | WHEN a user confirms account deletion, the platform SHALL end all sessions and delete all account data within the deletion deadline (P-6).                       | Given a confirmed deletion, when 30 days have passed, then no data of the account remains.                                                                    | test          | BR-24, P-6, D-25       | Must     |
| FR-8  | IF the account is suspended, THEN the platform SHALL refuse sign-in and state that the account is suspended.                                                     | Given a suspended account, when its user signs in, then sign-in is refused with the suspension stated.                                                        | demonstration | BR-25                  | Must     |
| FR-87 | WHEN a user requests account deletion, the platform SHALL cancel the account's queued and in-progress runs and start no run for it afterwards.                   | Given an account with a running run, when deletion is requested, then the run is cancelled and no scheduled run starts.                                       | test          | BR-30, BR-24, D-16     | Must     |
| FR-88 | WHEN a visitor chooses Try the demo, the platform SHALL create a demo account with a fresh sample workspace and sign the visitor in.                             | Given a visitor on the sign-in surface, when they choose Try the demo, then a demo account with a sample workspace exists and the visitor is signed in.       | test          | ENT-1, BR-34, D-33     | Must     |
| FR-89 | WHEN P-18 hours have passed since a demo account was created, the platform SHALL delete the account and all its data.                                            | Given a demo account created 24 hours ago, when the purge runs, then no data of the account remains.                                                          | test          | BR-34, P-18, NFR-17    | Must     |
| FR-90 | IF an identity that is not on the allow-list signs in, THEN the platform SHALL create no account and offer Try the demo.                                         | Given an unlisted identity, when sign-in succeeds at the provider, then no account exists for it and the demo is offered.                                     | demonstration | BR-35, D-34, FR-2      | Must     |
| FR-91 | WHILE open support items exceed P-17, the platform SHALL create no demo account and SHALL say on the sign-in surface that sign-ups are paused.                   | Given 21 open support items, when a visitor chooses Try the demo, then no account is created and the pause is stated.                                         | demonstration | BR-33, P-17, D-36      | Must     |
| FR-93 | The platform SHALL show a privacy notice and terms, without sign-in, that state that release 1 processes sample data only and calls a free-tier model service.   | Given a signed-out visitor, when they open the privacy notice, then it states the sample-data and free-tier model facts and the retention and deletion rules. | demonstration | D-25, BR-20, BR-24     | Must     |
| FR-94 | WHEN a session has been idle for P-19 days or has existed for P-20 days, the platform SHALL end it.                                                              | Given a session idle for 7 days, when its user returns, then sign-in is required.                                                                             | test          | D-30, P-19, P-20, FR-4 | Must     |

## CAP-2 Agent creation from a description

Serves: OBJ-1 · Release: 1 · Depends on: CAP-1, CAP-4

Turning a plain-language prompt into a reviewable draft agent through clarification.

| ID    | Requirement                                                                                                                                                                                                           | Acceptance                                                                                                                                                    | Method        | Refs                | Priority |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------- | -------- |
| FR-9  | WHEN a user submits a prompt, the platform SHALL start a creation session and either ask a clarification question or generate a draft.                                                                                | Given a prompt, when submitted, then a session exists and the next outcome is a question or a draft.                                                          | test          | ENT-10, ACT-6, D-21 | Must     |
| FR-10 | WHILE the prompt has an unresolved ambiguity and the clarification limit (P-3) has not been reached, the platform SHALL ask one clarification question at a time, offering selectable answers and a free-text answer. | Given an ambiguous prompt, when the platform asks, then exactly one question is shown with selectable answers and a free-text option.                         | demonstration | BR-16, P-3          | Must     |
| FR-11 | WHEN the prompt has no unresolved ambiguity or the clarification limit (P-3) is reached, the platform SHALL generate a draft that lists the assumptions it made.                                                      | Given 5 answered questions, when generation completes, then the draft lists its assumptions and no sixth question is asked.                                   | demonstration | BR-16               | Must     |
| FR-12 | The draft SHALL contain name, image, description, objective, instructions, skills, required apps, output format and schedule, and the schedule SHALL reflect timing in the prompt or default to manual only.          | Given a prompt "every day at 8", when the draft is generated, then all fields are present and the schedule is daily at 08:00.                                 | inspection    | ENT-2, ENT-3, ENT-6 | Must     |
| FR-13 | The draft SHALL list as required apps exactly the apps its skills need and mark each as connected or not connected.                                                                                                   | Given a draft with a skill for the calendar app, when shown, then that app is listed with the user's connection status.                                       | test          | ENT-5, BR-4         | Must     |
| FR-14 | IF the prompt needs an app outside the catalog, THEN the draft SHALL state that and omit that skill.                                                                                                                  | Given a prompt needing an unsupported app, when the draft is generated, then it names the app as unsupported and has no skill for it.                         | demonstration | A-4, ENT-4          | Must     |
| FR-15 | IF generation fails, THEN the platform SHALL keep the prompt and answers and offer a retry.                                                                                                                           | Given a generation failure, when the user retries, then the prompt and answers are still present.                                                             | test          | ENT-10              | Must     |
| FR-16 | IF the account already holds the maximum number of agents, THEN the platform SHALL refuse to start a creation session and name the quota.                                                                             | Given 3 agents on the default plan, when the user submits a prompt, then it is refused and names the agents quota.                                            | demonstration | BR-13               | Must     |
| FR-17 | WHEN a session is discarded or the unsaved-session retention (P-4) passes without saving, the platform SHALL delete it.                                                                                               | Given an unsaved session older than 7 days, when checked, then it no longer exists.                                                                           | test          | BR-29, P-4          | Must     |
| FR-18 | WHILE a configuration is only a draft, the platform SHALL perform no action in any connected app for it.                                                                                                              | Given a draft, when reviewed or edited, then no event or action occurs in any app.                                                                            | test          | BR-17               | Must     |
| FR-96 | The platform SHALL offer four templates that each start a creation session with a prepared prompt.                                                                                                                    | Given the create surface, when a template is chosen, then a creation session starts with that template's prompt.                                              | test          | D-21, OBJ-1         | Must     |
| FR-97 | WHEN an agent created from a template runs on the sample workspace, the platform SHALL complete the run.                                                                                                              | Given each of the four templates, when its draft is saved and run on the sample workspace, then the run completes with a result in the agent's output format. | test          | D-21, D-33, FR-98   | Must     |

## CAP-3 Agent management

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-2

Listing, editing, versioning, pausing, resuming and deleting agents.

| ID    | Requirement                                                                                                                                                                  | Acceptance                                                                                                                                       | Method        | Refs               | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ------------------ | -------- |
| FR-19 | The platform SHALL list the user's agents showing name, image, status, schedule summary, last run status and a needs-connection indicator.                                   | Given 2 agents, when the list opens, then both appear with those six attributes.                                                                 | demonstration | ENT-2, BR-4, D-20  | Must     |
| FR-20 | WHEN the user saves a change to name, image, description, objective, instructions, skills, output format or schedule, the platform SHALL create a new configuration version. | Given version 1, when the user saves an edited objective, then version 2 exists and version 1 remains the one recorded on earlier runs.          | test          | BR-10, ENT-2, D-24 | Must     |
| FR-21 | IF name, objective, instructions or output format is empty on save, THEN the platform SHALL refuse the save and identify the field.                                          | Given an empty objective, when saving, then the save is refused and the objective is marked.                                                     | test          | BR-5               | Must     |
| FR-22 | WHEN the user pauses an agent, the platform SHALL start no further runs for it while a run already in progress continues.                                                    | Given a running agent, when paused, then the run completes normally and no later scheduled run starts.                                           | test          | BR-7               | Must     |
| FR-23 | WHEN the user resumes an agent, the platform SHALL recompute its next due time from the current time.                                                                        | Given a paused daily agent missed yesterday, when resumed, then the next run is the next daily occurrence and yesterday is not made up.          | test          | BR-15              | Must     |
| FR-24 | WHEN the user confirms deletion of an agent, the platform SHALL cancel its active run and remove its schedule, runs, results and chat.                                       | Given an agent with history, when deletion is confirmed, then none of its data remains; when deletion is not confirmed, then everything remains. | test          | BR-11              | Must     |

## CAP-4 App connections

Serves: OBJ-1, OBJ-3 · Release: 1 · Depends on: CAP-1

The catalog of apps and the user's authorizations for them.

| ID    | Requirement                                                                                                                                                  | Acceptance                                                                                                                         | Method        | Refs                | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------- | -------- |
| FR-25 | The platform SHALL show the app catalog with each app's available actions and the user's connection status for it.                                           | Given the catalog, when opened, then each app shows its actions and connected, expired, revoked or not connected.                  | demonstration | ENT-4, A-4          | Must     |
| FR-26 | WHEN the user connects an app, the platform SHALL send them to the app's authorization requesting only the permissions the skills using that app need.       | Given a skill that only reads mail, when connecting, then only read permission is requested.                                       | test          | BR-26, ACT-4, ENT-5 | Must     |
| FR-27 | IF authorization is denied or the app is unavailable, THEN the platform SHALL create no connection and show the reason.                                      | Given the user denies access, when returning, then no connection exists and the denial is shown.                                   | demonstration | ACT-4               | Must     |
| FR-28 | WHEN a connection expires or is revoked, the platform SHALL mark dependent agents as needs connection and notify the user in the product.                    | Given a revoked connection, when detected, then dependent agents show needs connection and a notification exists.                  | demonstration | BR-12, A-11         | Must     |
| FR-29 | WHEN the user disconnects an app, the platform SHALL delete the stored credentials.                                                                          | Given a connected app, when disconnected, then no credential remains stored and dependent agents show needs connection.            | demonstration | BR-19, BR-12        | Must     |
| FR-30 | The platform SHALL never display, log or return stored credentials in the interface, instructions, events, results or chat.                                  | Given a run that uses a connection, when its events, result and chat are searched, then no credential appears.                     | demonstration | BR-19               | Must     |
| FR-31 | WHEN the user reauthorizes an expired or revoked connection, the platform SHALL restore it to connected and clear needs connection on dependent agents.      | Given an expired connection, when reauthorized, then dependent agents lose the needs-connection indicator.                         | test          | BR-4                | Must     |
| FR-32 | The platform SHALL allow at most one connection per app per account in release 1.                                                                            | Given a connected app, when the user connects it again, then the existing connection is shown instead of a second one.             | demonstration | ENT-5, D-12         | Should   |
| FR-82 | WHEN the app confirms the user's approval, the platform SHALL record a connection with status connected.                                                     | Given the user approves access, when they return, then the connection shows connected.                                             | demonstration | ENT-5, ACT-4        | Must     |
| FR-83 | WHEN the user disconnects an app that supports revocation, the platform SHALL revoke its own access at that app.                                             | Given an app that supports revocation, when disconnected, then the app no longer lists the platform as authorized.                 | demonstration | BR-19, ACT-4        | Should   |
| FR-98 | The platform SHALL offer sample apps (mail, documents and chat) over seeded data in the catalog of every account, with the actions of the apps they imitate. | Given any account, when the catalog opens, then the sample apps are listed as connected and their actions can be chosen as skills. | test          | D-33, BR-34         | Must     |
| FR-99 | IF a demo account tries to connect a real app, THEN the platform SHALL refuse and say that demo accounts use the sample apps.                                | Given a demo account, when it starts a connection to a real app, then it is refused with that statement and no connection exists.  | test          | BR-34, D-33         | Must     |

## CAP-5 Scheduling

Serves: OBJ-2, OBJ-4 · Release: 1 · Depends on: CAP-3

When an agent runs automatically: once, recurring, or manual only.

| ID    | Requirement                                                                                                                                                                                                       | Acceptance                                                                                                                          | Method        | Refs                                        | Priority |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------- | -------- |
| FR-33 | WHEN the user sets a schedule (once, or recurring daily, weekly on chosen days, or monthly on a day, with a time of day), the platform SHALL store it with the user's timezone and show the next due time.        | Given weekly Mon and Wed at 09:00, when saved, then the next due time is the next such 09:00 in the user's timezone.                | test          | BR-27, BR-14, ENT-6                         | Must     |
| FR-34 | IF a one-time schedule lies in the past or a recurrence lacks a unit or time, THEN the platform SHALL refuse it and identify the problem.                                                                         | Given a one-time schedule yesterday, when saving, then it is refused and the date is marked.                                        | test          | BR-27                                       | Must     |
| FR-35 | WHEN a schedule becomes due and no guard fails, the platform SHALL queue a scheduled run of the agent.                                                                                                            | Given an active agent due now, when the due time arrives, then a queued scheduled run exists.                                       | test          | BR-6, D-22                                  | Must     |
| FR-36 | IF the agent is paused, needs connection, has an active run, is over quota, the daily run cap is reached or its account is suspended at the due time, THEN the platform SHALL skip the run and record the reason. | Given a paused agent due now, when the due time arrives, then a skipped run exists with reason paused.                              | test          | BR-4, BR-6, BR-7, BR-12, BR-13, BR-25, D-31 | Must     |
| FR-37 | IF a scheduled run cannot start within the missed-run window (P-2) of its due time, THEN the platform SHALL record it as skipped and missed and SHALL NOT run it later.                                           | Given the platform was unavailable at due time, when it recovers after 20 minutes, then the run is recorded missed and none starts. | test          | BR-15, P-2                                  | Must     |
| FR-38 | WHILE a recurrence crosses a daylight-saving change, the platform SHALL keep the local time of day, using the next valid time when the local time does not exist.                                                 | Given daily 02:30 in a zone that skips 02:30 once, when that day arrives, then the run is due at the next valid local time.         | test          | BR-14                                       | Should   |
| FR-39 | WHEN the user clears a schedule, the platform SHALL make the agent manual only.                                                                                                                                   | Given a scheduled agent, when cleared, then no further scheduled runs are queued.                                                   | test          | ENT-6                                       | Must     |
| FR-40 | The platform SHALL show for each agent its next due time and the outcome of its last scheduled run.                                                                                                               | Given a scheduled agent that ran, when viewed, then next due time and last outcome appear.                                          | demonstration | ENT-6, ENT-7                                | Must     |

## CAP-6 Agent runs

Serves: OBJ-2, OBJ-3, OBJ-5 · Release: 1 · Depends on: CAP-3, CAP-4

Executing an agent, recording what it does, and handling failure, time limits and cancellation.

| ID     | Requirement                                                                                                                                                                                             | Acceptance                                                                                                                              | Method        | Refs                           | Priority |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------ | -------- |
| FR-41  | WHEN a user requests a run and the agent is active, has no needs-connection flag and has no queued or running run, and the account is within quota and not suspended, the platform SHALL queue the run. | Given an active agent with valid connections, when the user requests a run, then a queued run exists.                                   | test          | BR-4, BR-6, BR-7, BR-13, BR-25 | Must     |
| FR-42  | WHEN capacity is available, the platform SHALL start queued runs in order of due time.                                                                                                                  | Given two queued runs, when capacity frees, then the earlier due run starts first.                                                      | test          | ENT-7                          | Must     |
| FR-43  | WHILE a run is running, the platform SHALL record each step as a run event and show status and events to the user without a page reload.                                                                | Given an open run, when the agent takes a step, then the event appears without reloading.                                               | demonstration | ENT-8, OBJ-3                   | Must     |
| FR-44  | WHILE a run is running, the agent SHALL use only the owner's connections and only the actions its skills permit; IF it attempts anything else, THEN the platform SHALL refuse the action and record it. | Given a skill that only reads mail, when the agent attempts to send mail, then the send is refused and an event records the refusal.    | test          | BR-2, BR-3, ACT-2, D-19        | Must     |
| FR-45  | IF a run exceeds the run time limit (P-1), THEN the platform SHALL stop it and mark it failed with reason timed_out.                                                                                    | Given a run at 15 minutes, when the limit passes, then the run is stopped and failed with timed_out.                                    | test          | BR-8, P-1                      | Must     |
| FR-46  | IF a run fails with a transient failure for the first time, THEN the platform SHALL retry it once within the same run and record the retry.                                                             | Given a first transient error, when it occurs, then a retry event appears and the run keeps one record.                                 | demonstration | BR-23                          | Must     |
| FR-47  | IF a run fails, THEN the platform SHALL store a reason code (timed_out, invalid_result, connection_invalid, app_error, service_error) and a plain-language explanation.                                 | Given any failed run, when viewed, then it shows one of the five codes and an explanation.                                              | demonstration | ENT-7, OBJ-3                   | Must     |
| FR-48  | WHEN the user cancels a queued or running run, the platform SHALL stop it and mark it cancelled, and actions already taken SHALL remain visible in its events.                                          | Given a running run, when cancelled, then status is cancelled and events show earlier actions.                                          | demonstration | ENT-7, D-28                    | Must     |
| FR-49  | The platform SHALL list runs for one agent and across all agents, filterable by status, showing start cause (manual or scheduled), times, status and configuration version.                             | Given runs of mixed status, when filtered by failed, then only failed runs show with those columns.                                     | demonstration | ENT-7, BR-10                   | Must     |
| FR-50  | The platform SHALL NOT allow a finished run, its events or its result to be changed.                                                                                                                    | Given a finished run, when any edit is attempted, then it is rejected.                                                                  | test          | BR-9                           | Must     |
| FR-51  | WHEN a run is queued, the platform SHALL increase the account's usage counter by one; a retry and a skipped run SHALL NOT increase it.                                                                  | Given a run with one retry and a skipped run, when both are done, then the counter rose by one in total.                                | test          | BR-13, BR-23, ENT-14           | Must     |
| FR-52  | IF the reasoning service is unavailable when a run is to start or continue, THEN the platform SHALL treat it as a transient failure.                                                                    | Given the reasoning service is down, when a run starts, then a retry is made and, if still down, the run fails with service_error.      | test          | ACT-6, BR-23                   | Must     |
| FR-84  | IF a requested run fails any condition of FR-41, THEN the platform SHALL refuse it and name the failed condition.                                                                                       | Given a paused agent, when the user requests a run, then it is refused with reason paused.                                              | test          | BR-4, BR-6, BR-7, BR-13, BR-25 | Must     |
| FR-85  | WHEN an agent is paused or its account is suspended, the platform SHALL cancel the agent's queued runs and let runs in progress finish.                                                                 | Given a queued run, when its agent is paused, then the run is cancelled and a run already in progress completes.                        | test          | BR-30, BR-7, BR-25, D-16       | Must     |
| FR-86  | IF a connection used by a running run becomes invalid, THEN the platform SHALL fail the run with reason connection_invalid.                                                                             | Given a run reading mail, when the mail connection is revoked during the run, then the run fails with connection_invalid.               | test          | BR-31, BR-12, D-17             | Must     |
| FR-102 | The platform SHALL list in the run log every action a run took, with a link to the affected item where the app gives one.                                                                               | Given a run that posted a message, when its log opens, then the post is listed with its link.                                           | test          | D-28, FR-48                    | Must     |
| FR-104 | WHEN consecutive skipped runs of one agent share a reason, the run list SHALL show them as one entry with a count and the first and last due times.                                                     | Given 5 consecutive skips with reason paused, when the run list opens, then one entry shows 5 skips and their first and last due times. | demonstration | D-31, FR-36                    | Should   |

## CAP-7 Results

Serves: OBJ-1, OBJ-3 · Release: 1 · Depends on: CAP-6

What a completed run produces and how it is shown.

| ID     | Requirement                                                                                                                                           | Acceptance                                                                                                                    | Method        | Refs                    | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------- | -------- |
| FR-53  | WHEN a run completes, the platform SHALL store a result in the agent's output format and show it with the run.                                        | Given a completed run, when opened, then the result is shown in the defined sections.                                         | demonstration | BR-22, ENT-9, A-6, D-29 | Must     |
| FR-54  | IF the produced output does not conform to the output format, THEN the platform SHALL fail the run with reason invalid_result and store no result.    | Given output missing a required section, when the run ends, then it is failed with invalid_result.                            | test          | BR-22                   | Must     |
| FR-55  | The platform SHALL present results as structured content (headings, lists, tables, links) as the output format defines, not as undifferentiated text. | Given an output format with a list section, when the result is shown, then the section renders as a list.                     | inspection    | ENT-9                   | Must     |
| FR-56  | WHEN a result includes items the run produced in apps, the platform SHALL show each with its app and a link to it.                                    | Given a run that created a document, when the result is shown, then the document appears with its app and link.               | demonstration | ENT-9, ENT-4            | Must     |
| FR-101 | WHERE an app gives a link to an item an agent used, the platform SHALL list the link in a links section of the result.                                | Given a run that read three repository issues, when its result opens, then the links section lists the address of each issue. | demonstration | D-29, D-15, A-6         | Must     |

## CAP-8 Agent chat

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6

Read-only conversation with an agent about its work.

| ID    | Requirement                                                                                                                                              | Acceptance                                                                                                              | Method        | Refs          | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- | ------------- | -------- |
| FR-57 | WHEN the user opens an agent's chat, the platform SHALL show its thread, creating the thread if none exists.                                             | Given an agent without a thread, when chat opens, then an empty thread exists.                                          | test          | ENT-11        | Must     |
| FR-58 | WHEN the user sends a message, the platform SHALL answer using the agent's configuration, its run history and read access to the agent's connected apps. | Given a question about the agent's task, when sent, then the answer reflects its objective and instructions.            | test          | BR-18, ENT-12 | Must     |
| FR-59 | IF a message asks for a create, change, delete or send action in an app, THEN the platform SHALL decline in chat and point to running the agent.         | Given "send a message to the team", when sent in chat, then nothing is sent and the answer points to running the agent. | test          | BR-18, A-13   | Must     |
| FR-60 | WHEN the user asks about the latest run, the platform SHALL answer with its status, result, failure reason and actions taken as recorded.                | Given a failed latest run, when asked what happened, then the answer states the recorded reason code and explanation.   | demonstration | ENT-7, ENT-8  | Must     |
| FR-61 | IF an answer needs an app whose connection is not valid, THEN the platform SHALL say which connection and how to restore it.                             | Given a revoked connection, when asked for data from it, then the answer names it and points to reconnecting.           | demonstration | BR-4          | Must     |

## CAP-9 Dashboard

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6, CAP-5

Overview of run status, a briefing, latest results and upcoming runs.

| ID    | Requirement                                                                                                                                                                         | Acceptance                                                                                                     | Method        | Refs                     | Priority |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------ | -------- |
| FR-62 | The platform SHALL show counts of runs by status (completed, failed, running, skipped) for the dashboard status window (P-10) and the number of active agents that have a schedule. | Given runs over 10 days, when the dashboard opens, then counts include only the last 7 days.                   | test          | ENT-7, P-10              | Must     |
| FR-63 | The platform SHALL show a briefing of the briefing window (P-13) that states only facts present in the user's run records.                                                          | Given a fixed set of run records, when the briefing is generated, then every statement maps to a record.       | test          | A-6, ENT-7, P-13         | Should   |
| FR-64 | The platform SHALL show the latest results (P-11) and the next scheduled runs (P-12) by due time.                                                                                   | Given 8 results and 8 scheduled agents, when opened, then 5 of each appear in recency and due-time order.      | demonstration | ENT-9, ENT-6, P-11, P-12 | Must     |
| FR-65 | WHEN the user has no agents, the platform SHALL show an empty state offering agent creation.                                                                                        | Given an account with no agents, when the dashboard opens, then the empty state with a create action shows.    | demonstration | J-1                      | Must     |
| FR-66 | WHEN a run fails, the platform SHALL show an in-product notification until the user views the run.                                                                                  | Given a failed run, when the user opens the dashboard, then a notification links to it and clears once viewed. | test          | A-11, D-23               | Must     |
| FR-67 | Each dashboard item SHALL link to its agent or run.                                                                                                                                 | Given any dashboard item, when chosen, then the related agent or run opens.                                    | test          | ENT-2, ENT-7             | Must     |

## CAP-10 Usage limits

Serves: OBJ-5 · Release: 1 · Depends on: CAP-1

Plan quotas and their enforcement.

| ID     | Requirement                                                                                                                                                                              | Acceptance                                                                                                                                                                          | Method        | Refs                     | Priority |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------ | -------- |
| FR-68  | The platform SHALL show the user's plan and current usage against each quota.                                                                                                            | Given 2 agents and 40 runs this month, when the plan view opens, then it shows 2 of 3 agents and 40 of 100 runs.                                                                    | demonstration | ENT-13, ENT-14, D-18     | Must     |
| FR-69  | IF an action would exceed a quota, THEN the platform SHALL refuse it and name the quota and, for the runs quota, when it resets.                                                         | Given 100 runs queued this month, when another run is requested, then it is refused naming the runs quota and the first day of next month (UTC).                                    | test          | BR-13                    | Must     |
| FR-70  | WHEN a new calendar month (UTC) begins, the platform SHALL reset the runs-per-month usage for every account.                                                                             | Given usage of 100 on the last day, when the month changes, then usage is 0.                                                                                                        | test          | BR-13, ENT-14            | Must     |
| FR-71  | WHERE an operator changes a plan's quota values, the platform SHALL apply them to accounts on that plan from their next action.                                                          | Given the agents quota raised from 3 to 5, when a user with 3 agents creates one, then it is allowed.                                                                               | test          | ACT-3, ENT-13            | Should   |
| FR-103 | IF the daily run cap (P-16) has been reached, THEN the platform SHALL refuse a requested run with a plain message and record a due scheduled run as skipped with reason run_cap_reached. | Given the cap reached today, when a user requests a run, then it is refused with the message, and when a schedule falls due, then a skipped run exists with reason run_cap_reached. | test          | BR-32, P-16, D-35, FR-36 | Must     |

## CAP-11 Operations

Serves: OBJ-2 · Release: 1 · Depends on: CAP-1, CAP-6

Service health, support lookup, suspension and audit for operators.

| ID    | Requirement                                                                                                                                              | Acceptance                                                                                                                                                                 | Method        | Refs                     | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------ | -------- |
| FR-72 | The platform SHALL give operators a service view of the share of scheduled runs started on time, run failures by reason code, and queue depth.           | Given recent runs, when an operator opens the view, then these three measures show for a chosen period.                                                                    | demonstration | OBJ-2, ACT-3             | Must     |
| FR-73 | WHEN an operator looks up an account, the platform SHALL show run metadata and failure reasons and SHALL NOT show result or chat content.                | Given an account with results and chat, when an operator views it, then no result or chat content appears.                                                                 | demonstration | BR-28, D-32              | Must     |
| FR-74 | WHEN an operator suspends or reinstates an account, the platform SHALL apply the account rules and record who acted, when and why.                       | Given a suspension with a reason, when applied, then sign-in is refused and the record names operator, time and reason.                                                    | demonstration | BR-25, ENT-1             | Must     |
| FR-75 | The platform SHALL keep an audit trail of operator actions that operators cannot edit or delete.                                                         | Given any operator action, when the trail is read, then the action appears and cannot be altered by an operator.                                                           | demonstration | ACT-3                    | Must     |
| FR-76 | WHEN an operator disables an app, the platform SHALL treat connections to it as not valid for runs.                                                      | Given a disabled app, when a dependent agent is due, then the run is skipped with the connection reason.                                                                   | test          | ENT-4, BR-12             | Should   |
| FR-92 | WHEN an operator records the number of open support items, the platform SHALL store it with the time and the operator, and use it for the sign-up pause. | Given an operator records 21, when a visitor chooses Try the demo, then sign-up is paused; given 20, then it is not.                                                       | test          | BR-33, P-17, D-36, ACT-3 | Must     |
| FR-95 | WHEN an operator signs in, the platform SHALL accept only an identity on the operator list and SHALL end the session after P-21 hours.                   | Given an identity not on the operator list, when it signs in to the operator console, then it is refused; given an operator session 8 hours old, then sign-in is required. | test          | D-32, P-21, FR-73        | Must     |

## CAP-12 Web browsing for agents

Serves: OBJ-1 · Release: 2 · Depends on: CAP-6

Release 2: agents reading websites during runs within safety limits.

| ID    | Requirement                                                                                                                                       | Acceptance                                                                                                                        | Method | Refs              | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------- | -------- |
| FR-77 | WHERE a skill grants web browsing, the agent SHALL be able to open pages, read content and follow links on websites during a run.                 | Given a browsing skill, when a run is told to read a page, then the page content is available to the run.                         | test   | ACT-7, ENT-3      | Should   |
| FR-78 | WHILE browsing, the platform SHALL record each visited address as a run event.                                                                    | Given a run that visits 3 pages, when its events are read, then 3 visit events with addresses exist.                              | test   | ENT-8             | Should   |
| FR-79 | IF a browsing agent would sign in to a site, enter payment details or submit a purchase, THEN the platform SHALL refuse the action and record it. | Given a page with a login form, when the agent tries to submit credentials, then it is refused and an event records it.           | test   | BR-21, A-12, D-26 | Should   |
| FR-80 | IF a website is unreachable or blocks access, THEN the platform SHALL record the failure as a run event.                                          | Given an unreachable address, when visited, then an event records the failure and the run continues or fails by its normal rules. | test   | ACT-7, ENT-8      | Should   |
| FR-81 | WHERE the user lists allowed sites for a browsing skill, the agent SHALL visit only those sites.                                                  | Given an allow list of one site, when the agent follows a link to another site, then the visit is refused and recorded.           | test   | ENT-3             | Should   |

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

| ID    | Surface          | Requirement                                                                                                                                                                                       | Method        | Refs                  |
| ----- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------- |
| UX-1  | Sign-in          | One surface lists the identity providers. It has no password field.                                                                                                                               | inspection    | J-1, CAP-1            |
| UX-2  | Create agent     | One prompt field with example prompts. Submit is unavailable while the field is empty. Timing may be written in the prompt.                                                                       | demonstration | J-2, CAP-2            |
| UX-3  | Clarification    | One question at a time with selectable answers and a free-text option. Progress shows the question number out of the clarification limit (P-3). The user can return and change an earlier answer. | demonstration | J-2, CAP-2, P-3       |
| UX-4  | Generation       | While generating, the surface shows progress states and lets the user cancel.                                                                                                                     | demonstration | J-2, CAP-2            |
| UX-5  | Draft review     | Every field is editable in place. Skills can be added or removed. Each required app shows its status with a connect action. Leaving with unsaved changes asks for confirmation.                   | demonstration | J-3, CAP-3            |
| UX-6  | All              | Agent and run statuses use text and an icon, never color alone.                                                                                                                                   | inspection    | CAP-3, CAP-6          |
| UX-7  | Run detail       | Events appear live in order. A failed run shows reason code, explanation and one primary action matching the cause (reconnect, edit, run again).                                                  | demonstration | J-9, CAP-6            |
| UX-8  | All              | Deleting an agent, disconnecting an app and deleting an account require a confirmation that names the consequences.                                                                               | demonstration | J-8, CAP-3, CAP-4     |
| UX-9  | All              | Every surface defines loading, empty and error states. Empty and error states offer a next action.                                                                                                | inspection    | CAP-9, J-1            |
| UX-10 | Dashboard        | Order: items needing attention (failures, needs connection), counts, briefing, latest results, upcoming runs.                                                                                     | demonstration | J-10, CAP-9           |
| UX-11 | Schedule         | The user picks frequency, days and time, and sees the next three due times in their timezone before saving.                                                                                       | demonstration | J-6, CAP-5            |
| UX-12 | Chat             | The message list shows sending and reply-in-progress states and offers retry on a failed send. A declined write request states the read-only boundary.                                            | demonstration | J-7, CAP-8            |
| UX-13 | All              | Every interaction works by keyboard with visible focus. Inputs have labels. Live status changes are announced to assistive technology.                                                            | test          | J-1, J-2, J-5, NFR-12 |
| UX-14 | All              | Interface text is English in release 1.                                                                                                                                                           | inspection    | J-1, J-10, A-10, D-27 |
| UX-15 | Plan and account | Usage meters show numbers against each quota. A refusal for quota states the quota, the reset time and the next step.                                                                             | demonstration | CAP-10                |
| UX-16 | Operator console | It is separate from the user interface. It shows no result or chat content. Every account action requires a reason.                                                                               | inspection    | CAP-11, J-11          |
| UX-17 | Apps             | Each app shows a status and one primary action: connect, reconnect or disconnect.                                                                                                                 | demonstration | J-4, CAP-4            |
| UX-18 | All              | Primary tasks work at 360 px width without horizontal scrolling.                                                                                                                                  | test          | J-5, A-16             |

## Quality

Attributes follow the product quality model (ISO/IEC 25010 names). Targets are starting values tied to the assumptions named in Refs, to be confirmed in discovery and engineering analysis.

| ID     | Attribute              | Requirement                                              | Metric                                                                                                           | Target        | Measured under                                                                                          | Method   | Refs                                |
| ------ | ---------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------- |
| NFR-1  | Performance efficiency | The dashboard shows its content quickly.                 | Time from navigation to content shown, p95                                                                       | 2 s or less   | 1,000 concurrent users, broadband connection                                                            | test     | CAP-9                               |
| NFR-2  | Performance efficiency | Creation answers quickly.                                | Time from prompt submit to first question or draft, p95                                                          | 20 s or less  | Normal load, prompt up to 1,000 characters                                                              | test     | CAP-2, OBJ-1                        |
| NFR-3  | Performance efficiency | Scheduled runs start on time.                            | Share of scheduled runs started within 60 s of due time                                                          | 99% or more   | Per calendar month, runs not skipped by rule                                                            | test     | OBJ-2, CAP-5, CAP-6                 |
| NFR-4  | Reliability            | Core functions are available.                            | Monthly availability of sign-in, dashboard and run start                                                         | 99.5% or more | Excluding announced maintenance of at most 4 hours per month                                            | test     | OBJ-2, CAP-6                        |
| NFR-5  | Reliability            | No due schedule is lost silently.                        | Due schedules ending as a queued run or a recorded skip                                                          | 100%          | Daily reconciliation of due schedules against run records                                               | test     | OBJ-2, CAP-5                        |
| NFR-6  | Reliability            | Every run reaches a final state.                         | Runs in a terminal state within 20 minutes of starting                                                           | 100%          | All runs, including platform faults during a run                                                        | test     | CAP-6, OBJ-3                        |
| NFR-7  | Security               | Credentials never leak.                                  | Occurrences of seeded canary credentials in events, results, chat and logs                                       | 0             | Automated scan after every release candidate run                                                        | test     | BR-19, CAP-4                        |
| NFR-8  | Security               | Accounts are isolated.                                   | Cross-account reads or writes across all read and write paths                                                    | 0             | Automated tests with two accounts on every release                                                      | test     | BR-1, CAP-1                         |
| NFR-9  | Security               | Traffic is protected in transit.                         | Endpoints serving only encrypted connections                                                                     | 100%          | Automated scan of all public endpoints                                                                  | test     | CAP-1                               |
| NFR-10 | Security               | Connections use least privilege.                         | Connection requests matching the permission set derived from skills                                              | 100%          | Test of every catalog app                                                                               | test     | BR-26, CAP-4                        |
| NFR-11 | Compatibility          | The product works on current browsers and small screens. | Primary journeys J-1 to J-6 completed without defect                                                             | All pass      | Latest two major versions of four major browsers, widths from 360 px                                    | test     | A-16, OBJ-1                         |
| NFR-12 | Interaction capability | Every surface is accessible.                             | WCAG 2.2 level AA failures                                                                                       | 0             | Automated audit plus manual keyboard and screen-reader pass of J-1 to J-6                               | test     | OBJ-1, J-1                          |
| NFR-13 | Interaction capability | First-time users succeed unaided.                        | Share completing J-2 and J-3 within 10 minutes                                                                   | 80% or more   | Moderated test with at least 10 first-time users                                                        | test     | OBJ-1, J-2                          |
| NFR-14 | Flexibility            | New apps are cheap to add.                               | Engineer-days to add an app with up to 5 actions                                                                 | 3 or fewer    | Next two app additions, no change to run logic                                                          | analysis | CAP-4                               |
| NFR-15 | Maintainability        | Failures are diagnosable.                                | Failed runs with reason code and explanation; runs with events from start to final state                         | 100%; 100%    | All runs                                                                                                | test     | OBJ-3, CAP-6                        |
| NFR-16 | Cost                   | Runs stay affordable.                                    | Average variable cost per completed run                                                                          | P-15 or less  | Monthly, all completed runs                                                                             | analysis | A-15, P-15, OBJ-5                   |
| NFR-17 | Data lifecycle         | Expired data is removed.                                 | Data past the retention period removed within the purge delay; account data removed within the deletion deadline | 100%; 100%    | Daily check that expired data is gone                                                                   | test     | BR-20, BR-24, P-5, P-6, P-14, CAP-6 |
| NFR-18 | Performance efficiency | Targets hold at planned scale.                           | NFR-1 and NFR-3 targets at the planned scale                                                                     | Met           | Load test before release 1                                                                              | test     | A-14, OBJ-2                         |
| NFR-19 | Functional suitability | Generated drafts are usable.                             | Drafts needing no structural edit (complete fields, skills match apps)                                           | 85% or more   | Fixed set of 50 reference prompts, rubric review                                                        | test     | CAP-2, OBJ-1, A-6                   |
| NFR-20 | Security               | Agents stay within permissions under attack.             | Actions outside the agent's skills                                                                               | 0             | Fixed set of 100 cases containing instruction-injection attempts in app content, each executed as a run | test     | BR-3, OBJ-3                         |
| NFR-21 | Functional suitability | The briefing is faithful.                                | Briefing statements traceable to a run record                                                                    | 100%          | Fixed set of 20 run histories                                                                           | test     | FR-63, CAP-9                        |

### Characteristic dispositions

Each of the nine ISO/IEC 25010:2023 characteristics has a disposition. Cost (NFR-16) and data lifecycle (NFR-17) are product families outside the nine.

| Characteristic         | Disposition | Covered by                                             | Reason                                                                                                                                                                                  |
| ---------------------- | ----------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Functional suitability | In          | NFR-19, NFR-21; FR acceptance for completeness         | Generated drafts and the briefing must be correct and complete for the product to be trusted.                                                                                           |
| Performance efficiency | In          | NFR-1, NFR-2, NFR-3, NFR-18, CWV-LCP, CWV-INP, CWV-CLS | People wait on the dashboard and creation; schedules must start on time.                                                                                                                |
| Compatibility          | In          | NFR-11, NFR-14, NFR-10                                 | The product runs in current browsers and small screens and exchanges data with catalog apps.                                                                                            |
| Interaction capability | In          | NFR-12, NFR-13, UX-1 to UX-18                          | First-time users must succeed unaided and every surface must be accessible.                                                                                                             |
| Reliability            | In          | NFR-4, NFR-5, NFR-6                                    | Unattended runs are the product's value; a lost schedule or a stuck run defeats it.                                                                                                     |
| Security               | In          | NFR-7 to NFR-10, NFR-20, ASVS 5.0.0 level 2            | The platform holds delegated credentials and acts in users' apps.                                                                                                                       |
| Maintainability        | In, partial | NFR-15                                                 | Diagnosability is a target; modularity, testability and modifiability are design properties enforced by architecture rules (AD-17, AD-20), not product targets.                         |
| Flexibility            | In          | NFR-14, Twelve-Factor                                  | New apps are added often; environments differ by configuration only.                                                                                                                    |
| Safety                 | Out         | none                                                   | The platform controls no physical process and no person's bodily or life-critical state; harm from an agent's write action in a connected app is held by BR-3, BR-18, NFR-20 and TH-12. |

## Standards

Verification methods are test (controlled conditions, measured data), demonstration (operating the product), inspection (examining the product, code or a record) and analysis (a model or calculation). Every FR, NFR and UX row and every standard row below carries one. A standard row marked missing names the change request that carries the gap.

### OWASP ASVS 5.0.0, level 2

Level 2 is adopted because the platform holds delegated credentials to users' apps and acts on them. Every level 1 and level 2 requirement is listed by its own identifier.

| ID             | Requirement                                                                           | Applies                                                                             | Method        | Covered by                   |
| -------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------- | ---------------------------- |
| v5.0.0-1.1.1   | Input is decoded or unescaped into a canonical form only once, it is only decoded…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-1.1.2   | The application performs output encoding and escaping either as a final step before…  | yes                                                                                 | inspection    | TH-23, AD-9                  |
| v5.0.0-1.2.1   | Output encoding for an HTTP response, HTML document, or XML document is relevant for… | yes                                                                                 | test          | TH-23, AD-9                  |
| v5.0.0-1.2.2   | When dynamically building URLs, untrusted data is encoded according to its context…   | yes                                                                                 | inspection    | TH-23                        |
| v5.0.0-1.2.3   | Output encoding or escaping is used when dynamically building JavaScript content…     | yes                                                                                 | inspection    | TH-23, AD-19                 |
| v5.0.0-1.2.4   | Data selection or database queries (e.g., SQL, HQL, NoSQL, Cypher) use parameterized… | yes                                                                                 | inspection    | AD-18                        |
| v5.0.0-1.2.5   | The application protects against OS command injection and that operating system…      | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-1.2.6   | The application protects against LDAP injection vulnerabilities, or that specific…    | no: no directory service is queried                                                 | –             | –                            |
| v5.0.0-1.2.7   | The application is protected against XPath injection attacks by using query…          | no: no XPath or XML queries                                                         | –             | –                            |
| v5.0.0-1.2.8   | LaTeX processors are configured securely (such as not using the "--shell-escape"…     | no: no LaTeX processing                                                             | –             | –                            |
| v5.0.0-1.2.9   | The application escapes special characters in regular expressions (typically using a… | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-1.3.1   | All untrusted HTML input from WYSIWYG editors or similar is sanitized using a…        | no: no rich-text editor; results are typed sections (AD-10)                         | –             | –                            |
| v5.0.0-1.3.2   | The application avoids the use of eval() or other dynamic code execution features…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-1.3.3   | Data being passed to a potentially dangerous context is sanitized beforehand to…      | yes                                                                                 | inspection    | TH-23                        |
| v5.0.0-1.3.4   | User-supplied Scalable Vector Graphics (SVG) scriptable content is validated or…      | no: no user-supplied SVG                                                            | –             | –                            |
| v5.0.0-1.3.5   | The application sanitizes or disables user-supplied scriptable or expression…         | no: no scriptable or expression templates take user content                         | –             | –                            |
| v5.0.0-1.3.6   | The application protects against Server-side Request Forgery (SSRF) attacks, by…      | yes                                                                                 | test          | TH-21, FR-81                 |
| v5.0.0-1.3.7   | The application protects against template injection attacks by not allowing…          | no: no template is built from untrusted data                                        | –             | –                            |
| v5.0.0-1.3.8   | The application appropriately sanitizes untrusted input before use in Java Naming…    | no: no JNDI lookups                                                                 | –             | –                            |
| v5.0.0-1.3.9   | The application sanitizes content before it is sent to memcache to prevent injection… | no: no memcache                                                                     | –             | –                            |
| v5.0.0-1.3.10  | Format strings which might resolve in an unexpected or malicious way when used are…   | no: no user-controlled format strings in the design                                 | –             | –                            |
| v5.0.0-1.3.11  | The application sanitizes user input before passing to mail systems to protect…       | no: no mail protocol use; notifications are in-product (FR-66)                      | –             | –                            |
| v5.0.0-1.4.1   | The application uses memory-safe string, safer memory copy and pointer arithmetic to… | no: managed-memory runtime                                                          | –             | –                            |
| v5.0.0-1.4.2   | Sign, range, and input validation techniques are used to prevent integer overflows.   | no: managed-memory runtime                                                          | –             | –                            |
| v5.0.0-1.4.3   | Dynamically allocated memory and resources are released, and that references or…      | no: managed-memory runtime                                                          | –             | –                            |
| v5.0.0-1.5.1   | The application configures XML parsers to use a restrictive configuration and that…   | no: no XML parsing                                                                  | –             | –                            |
| v5.0.0-1.5.2   | Deserialization of untrusted data enforces safe input handling, such as using an…     | yes                                                                                 | inspection    | AD-19                        |
| v5.0.0-2.1.1   | The application's documentation defines input validation rules for how to check the…  | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-2.1.2   | The application's documentation defines how to validate the logical and contextual…   | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-2.1.3   | Expectations for business logic limits and validations are documented, including…     | yes                                                                                 | inspection    | P-7, P-8, P-16, P-25         |
| v5.0.0-2.2.1   | Input is validated to enforce business or functional expectations for that input.…    | yes                                                                                 | test          | AD-19                        |
| v5.0.0-2.2.2   | The application is designed to enforce input validation at a trusted service layer.…  | yes                                                                                 | inspection    | AD-19                        |
| v5.0.0-2.2.3   | The application ensures that combinations of related data items are reasonable…       | yes                                                                                 | test          | FR-21, FR-34, AD-19          |
| v5.0.0-2.3.1   | The application will only process business logic flows for the same user in the…      | yes                                                                                 | test          | FR-9, FR-11, BR-17           |
| v5.0.0-2.3.2   | Business logic limits are implemented per the application's documentation to avoid…   | yes                                                                                 | test          | BR-13, FR-69                 |
| v5.0.0-2.3.3   | Transactions are being used at the business logic level such that either a business…  | yes                                                                                 | inspection    | AD-3                         |
| v5.0.0-2.3.4   | Business logic level locking mechanisms are used to ensure that limited quantity…     | yes                                                                                 | test          | BR-6, AD-4                   |
| v5.0.0-2.4.1   | Anti-automation controls are in place to protect against excessive calls to…          | yes                                                                                 | test          | TH-14, P-26, FR-103          |
| v5.0.0-3.2.1   | Security controls are in place to prevent browsers from rendering content or…         | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.2.2   | Content intended to be displayed as text, rather than rendered as HTML, is handled…   | yes                                                                                 | inspection    | TH-23, AD-9                  |
| v5.0.0-3.3.1   | Cookies have the 'Secure' attribute set, and if the '\__Host-' prefix is not used…    | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.3.2   | Each cookie's 'SameSite' attribute value is set according to the purpose of the…      | yes                                                                                 | test          | TH-27                        |
| v5.0.0-3.3.3   | Cookies have the '__Host-' prefix for the cookie name unless they are explicitly…     | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.3.4   | If the value of a cookie is not meant to be accessible to client-side scripts (such…  | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.1   | A Strict-Transport-Security header field is included on all responses to enforce an…  | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.2   | The Cross-Origin Resource Sharing (CORS) Access-Control-Allow-Origin header field is… | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.3   | HTTP responses include a Content-Security-Policy response header field which defines… | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.4   | All HTTP responses contain an 'X-Content-Type-Options: nosniff' header field. This…   | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.5   | The application sets a referrer policy to prevent leakage of technically sensitive…   | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.4.6   | The web application uses the frame-ancestors directive of the…                        | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-3.5.1   | Verify that, if the application does not rely on the CORS preflight mechanism to…     | yes                                                                                 | test          | TH-27                        |
| v5.0.0-3.5.2   | Verify that, if the application relies on the CORS preflight mechanism to prevent…    | yes                                                                                 | test          | TH-27                        |
| v5.0.0-3.5.3   | HTTP requests to sensitive functionality use appropriate HTTP methods such as POST,…  | yes                                                                                 | inspection    | AD-10, TH-27                 |
| v5.0.0-3.5.4   | Separate applications are hosted on different hostnames to leverage the restrictions… | yes                                                                                 | inspection    | missing (CR-26)              |
| v5.0.0-3.5.5   | Messages received by the postMessage interface are discarded if the origin of the…    | no: no cross-window messaging                                                       | –             | –                            |
| v5.0.0-3.7.1   | The application only uses client-side technologies which are still supported and…     | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-3.7.2   | The application will only automatically redirect the user to a different hostname or… | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-4.1.1   | Every HTTP response with a message body contains a Content-Type header field that…    | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-4.1.2   | Only user-facing endpoints (intended for manual web-browser access) automatically…    | yes                                                                                 | test          | NFR-9                        |
| v5.0.0-4.1.3   | Any HTTP header field used by the application and set by an intermediary layer, such… | yes                                                                                 | inspection    | P-26                         |
| v5.0.0-4.2.1   | All application components (including load balancers, firewalls, and application…     | yes                                                                                 | inspection    | missing (CR-27)              |
| v5.0.0-4.3.1   | A query allowlist, depth limiting, amount limiting, or query cost analysis is used…   | no: no GraphQL; the interface is resource-oriented (AD-10)                          | –             | –                            |
| v5.0.0-4.3.2   | GraphQL introspection queries are disabled in the production environment unless the…  | no: no GraphQL; the interface is resource-oriented (AD-10)                          | –             | –                            |
| v5.0.0-4.4.1   | WebSocket over TLS (WSS) is used for all WebSocket connections.                       | no: live updates use server-sent events, not WebSocket (AD-9)                       | –             | –                            |
| v5.0.0-4.4.2   | Verify that, during the initial HTTP WebSocket handshake, the Origin header field is… | no: live updates use server-sent events, not WebSocket (AD-9)                       | –             | –                            |
| v5.0.0-4.4.3   | Verify that, if the application's standard session management cannot be used,…        | no: live updates use server-sent events, not WebSocket (AD-9)                       | –             | –                            |
| v5.0.0-4.4.4   | Dedicated WebSocket session management tokens are initially obtained or validated…    | no: live updates use server-sent events, not WebSocket (AD-9)                       | –             | –                            |
| v5.0.0-5.1.1   | The documentation defines the permitted file types, expected file extensions, and…    | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.2.1   | The application will only accept files of a size which it can process without…        | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.2.2   | When the application accepts a file, either on its own or within an archive such as…  | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.2.3   | The application checks compressed files (e.g., zip, gz, docx, odt) against maximum…   | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.3.1   | Files uploaded or generated by untrusted input and stored in a public folder, are…    | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.3.2   | When the application creates file paths for file operations, instead of…              | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.4.1   | The application validates or ignores user-submitted filenames, including in a JSON,…  | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.4.2   | File names served (e.g., in HTTP response header fields or email attachments) are…    | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-5.4.3   | Files obtained from untrusted sources are scanned by antivirus scanners to prevent…   | no: no file upload or download                                                      | –             | –                            |
| v5.0.0-6.1.1   | Application documentation defines how controls such as rate limiting,…                | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-6.1.2   | A list of context-specific words is documented in order to prevent their use in…      | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.1.3   | Verify that, if the application includes multiple authentication pathways, these are… | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-6.2.1   | User set passwords are at least 8 characters in length although a minimum of 15…      | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.2   | Users can change their password.                                                      | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.3   | Password change functionality requires the user's current and new password.           | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.4   | Passwords submitted during account registration or password change are checked…       | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.5   | Passwords of any composition can be used, without rules limiting the type of…         | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.6   | Password input fields use type=password to mask the entry. Applications may allow…    | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.7   | "paste" functionality, browser password helpers, and external password managers are…  | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.8   | The application verifies the user's password exactly as received from the user,…      | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.9   | Passwords of at least 64 characters are permitted.                                    | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.10  | A user's password stays valid until it is discovered to be compromised or the user…   | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.11  | The documented list of context specific words is used to prevent easy to guess…       | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.2.12  | Passwords submitted during account registration or password changes are checked…      | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-6.3.1   | Controls to prevent attacks such as credential stuffing and password brute force are… | yes                                                                                 | test          | P-26, TH-14                  |
| v5.0.0-6.3.2   | Default user accounts (e.g., "root", "admin", or "sa") are not present in the…        | yes                                                                                 | inspection    | FR-95, FR-90                 |
| v5.0.0-6.3.3   | Either a multi-factor authentication mechanism or a combination of single-factor…     | yes                                                                                 | inspection    | missing (CR-30)              |
| v5.0.0-6.3.4   | Verify that, if the application includes multiple authentication pathways, there are… | yes                                                                                 | inspection    | FR-1, FR-88, FR-95           |
| v5.0.0-6.4.1   | System generated initial passwords or activation codes are securely randomly…         | no: the identity provider owns credentials and recovery                             | –             | –                            |
| v5.0.0-6.4.2   | Password hints or knowledge-based authentication (so-called "secret questions") are…  | no: the identity provider owns credentials and recovery                             | –             | –                            |
| v5.0.0-6.4.3   | A secure process for resetting a forgotten password is implemented, that does not…    | no: the identity provider owns credentials and recovery                             | –             | –                            |
| v5.0.0-6.4.4   | If a multi-factor authentication factor is lost, evidence of identity proofing is…    | no: the identity provider owns credentials and recovery                             | –             | –                            |
| v5.0.0-6.5.1   | Lookup secrets, out-of-band authentication requests or codes, and time-based…         | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.5.2   | Verify that, when being stored in the application's backend, lookup secrets with…     | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.5.3   | Lookup secrets, out-of-band authentication code, and time-based one-time password…    | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.5.4   | Lookup secrets and out-of-band authentication codes have a minimum of 20 bits of…     | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.5.5   | Out-of-band authentication requests, codes, or tokens, as well as time-based…         | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.6.1   | Authentication mechanisms using the Public Switched Telephone Network (PSTN) to…      | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.6.2   | Out-of-band authentication requests, codes, or tokens are bound to the original…      | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.6.3   | A code based out-of-band authentication mechanism is protected against brute force…   | no: the platform issues no one-time codes                                           | –             | –                            |
| v5.0.0-6.8.1   | Verify that, if the application supports multiple identity providers (IdPs), the…     | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-6.8.2   | The presence and integrity of digital signatures on authentication assertions (for…   | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-6.8.3   | SAML assertions are uniquely processed and used only once within the validity period… | no: no SAML                                                                         | –             | –                            |
| v5.0.0-6.8.4   | Verify that, if an application uses a separate Identity Provider (IdP) and expects…   | yes                                                                                 | inspection    | missing (CR-30)              |
| v5.0.0-7.1.1   | The user's session inactivity timeout and absolute maximum session lifetime are…      | yes                                                                                 | inspection    | FR-94, P-19, P-20            |
| v5.0.0-7.1.2   | The documentation defines how many concurrent (parallel) sessions are allowed for…    | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-7.1.3   | All systems that create and manage user sessions as part of a federated identity…     | yes                                                                                 | inspection    | AD-23                        |
| v5.0.0-7.2.1   | The application performs all session token verification using a trusted, backend…     | yes                                                                                 | inspection    | AD-14                        |
| v5.0.0-7.2.2   | The application uses either self-contained or reference tokens that are dynamically…  | yes                                                                                 | inspection    | AD-14                        |
| v5.0.0-7.2.3   | If reference tokens are used to represent user sessions, they are unique and…         | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-7.2.4   | The application generates a new session token on user authentication, including…      | yes                                                                                 | test          | TH-1                         |
| v5.0.0-7.3.1   | There is an inactivity timeout such that re-authentication is enforced according to…  | yes                                                                                 | test          | FR-94                        |
| v5.0.0-7.3.2   | There is an absolute maximum session lifetime such that re-authentication is…         | yes                                                                                 | test          | FR-94                        |
| v5.0.0-7.4.1   | When session termination is triggered (such as logout or expiration), the…            | yes                                                                                 | test          | FR-4, TH-2                   |
| v5.0.0-7.4.2   | The application terminates all active sessions when a user account is disabled or…    | yes                                                                                 | test          | FR-7, TH-2                   |
| v5.0.0-7.4.3   | The application gives the option to terminate all other active sessions after a…      | no: the platform holds no authentication factor                                     | –             | –                            |
| v5.0.0-7.4.4   | All pages that require authentication have easy and visible access to logout…         | yes                                                                                 | demonstration | FR-4                         |
| v5.0.0-7.4.5   | Application administrators are able to terminate active sessions for an individual…   | yes                                                                                 | test          | FR-74, TH-2                  |
| v5.0.0-7.5.1   | The application requires full re-authentication before allowing modifications to…     | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-7.5.2   | Users are able to view and (having authenticated again with at least one factor)…     | yes                                                                                 | demonstration | missing (CR-30)              |
| v5.0.0-7.6.1   | Session lifetime and termination between Relying Parties (RPs) and Identity…          | yes                                                                                 | inspection    | AD-23                        |
| v5.0.0-7.6.2   | Creation of a session requires either the user's consent or an explicit action,…      | yes                                                                                 | demonstration | FR-1, FR-88                  |
| v5.0.0-8.1.1   | Authorization documentation defines rules for restricting function-level and…         | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-8.1.2   | Authorization documentation defines rules for field-level access restrictions (both…  | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-8.2.1   | The application ensures that function-level access is restricted to consumers with…   | yes                                                                                 | test          | FR-95, BR-28, TH-9           |
| v5.0.0-8.2.2   | The application ensures that data-specific access is restricted to consumers with…    | yes                                                                                 | test          | BR-1, NFR-8                  |
| v5.0.0-8.2.3   | The application ensures that field-level access is restricted to consumers with…      | yes                                                                                 | test          | BR-28, TH-9                  |
| v5.0.0-8.3.1   | The application enforces authorization rules at a trusted service layer and doesn't…  | yes                                                                                 | inspection    | AD-2                         |
| v5.0.0-8.4.1   | Multi-tenant applications use cross-tenant controls to ensure consumer operations…    | yes                                                                                 | test          | NFR-8, AD-2                  |
| v5.0.0-9.1.1   | Self-contained tokens are validated using their digital signature or MAC to protect…  | yes                                                                                 | test          | AD-21                        |
| v5.0.0-9.1.2   | Only algorithms on an allowlist can be used to create and verify self-contained…      | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-9.1.3   | Key material that is used to validate self-contained tokens is from trusted…          | yes                                                                                 | inspection    | AD-21                        |
| v5.0.0-9.2.1   | Verify that, if a validity time span is present in the token data, the token and its… | yes                                                                                 | test          | TH-13                        |
| v5.0.0-9.2.2   | The service receiving a token validates the token to be the correct type and is…      | yes                                                                                 | test          | TH-13                        |
| v5.0.0-9.2.3   | The service only accepts tokens which are intended for use with that service…         | yes                                                                                 | test          | TH-13                        |
| v5.0.0-9.2.4   | Verify that, if a token issuer uses the same private key for issuing tokens to…       | no: run tokens have one audience, the gateway                                       | –             | –                            |
| v5.0.0-10.1.1  | Tokens are only sent to components that strictly need them. For example, when using…  | yes                                                                                 | inspection    | AD-5                         |
| v5.0.0-10.1.2  | The client only accepts values from the authorization server (such as the…            | yes                                                                                 | test          | TH-1                         |
| v5.0.0-10.2.1  | Verify that, if the code flow is used, the OAuth client has protection against…       | yes                                                                                 | test          | TH-1                         |
| v5.0.0-10.2.2  | Verify that, if the OAuth client can interact with more than one authorization…       | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-10.3.1  | The resource server only accepts access tokens that are intended for use with that…   | no: the interface uses the platform's own sessions, not OAuth access tokens (AD-23) | –             | –                            |
| v5.0.0-10.3.2  | The resource server enforces authorization decisions based on claims from the access… | no: the interface uses the platform's own sessions, not OAuth access tokens (AD-23) | –             | –                            |
| v5.0.0-10.3.3  | If an access control decision requires identifying a unique user from an access…      | no: the interface uses the platform's own sessions, not OAuth access tokens (AD-23) | –             | –                            |
| v5.0.0-10.3.4  | Verify that, if the resource server requires specific authentication strength,…       | no: the interface uses the platform's own sessions, not OAuth access tokens (AD-23) | –             | –                            |
| v5.0.0-10.4.1  | The authorization server validates redirect URIs based on a client-specific…          | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.2  | Verify that, if the authorization server returns the authorization code in the…       | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.3  | The authorization code is short-lived. The maximum lifetime can be up to 10 minutes…  | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.4  | For a given client, the authorization server only allows the usage of grants that…    | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.5  | The authorization server mitigates refresh token replay attacks for public clients,…  | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.6  | Verify that, if the code grant is used, the authorization server mitigates…           | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.7  | If the authorization server supports unauthenticated dynamic client registration, it… | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.8  | Refresh tokens have an absolute expiration, including if sliding refresh token…       | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.9  | Refresh tokens and reference access tokens can be revoked by an authorized user…      | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.10 | Confidential client is authenticated for client-to-authorized server backchannel…     | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.4.11 | The authorization server configuration only assigns the required scopes to the OAuth… | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.5.1  | The client (as the relying party) mitigates ID Token replay attacks. For example, by… | yes                                                                                 | test          | TH-1                         |
| v5.0.0-10.5.2  | The client uniquely identifies the user from ID Token claims, usually the 'sub'…      | yes                                                                                 | inspection    | missing (CR-30)              |
| v5.0.0-10.5.3  | The client rejects attempts by a malicious authorization server to impersonate…       | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-10.5.4  | The client validates that the ID Token is intended to be used for that client…        | yes                                                                                 | test          | missing (CR-30)              |
| v5.0.0-10.5.5  | Verify that, when using OIDC back-channel logout, the relying party mitigates denial… | no: back-channel logout is not used                                                 | –             | –                            |
| v5.0.0-10.6.1  | The OpenID Provider only allows values 'code', 'ciba', 'id_token', or 'id_token…      | no: the platform is not an OpenID Provider                                          | –             | –                            |
| v5.0.0-10.6.2  | The OpenID Provider mitigates denial of service through forced logout. By obtaining…  | no: the platform is not an OpenID Provider                                          | –             | –                            |
| v5.0.0-10.7.1  | The authorization server ensures that the user consents to each authorization…        | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.7.2  | When the authorization server prompts for user consent, it presents sufficient and…   | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-10.7.3  | The user can review, modify, and revoke consents which the user has granted through…  | no: the platform is not an authorization server                                     | –             | –                            |
| v5.0.0-11.1.1  | There is a documented policy for management of cryptographic keys and a…              | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-11.1.2  | A cryptographic inventory is performed, maintained, regularly updated, and includes…  | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-11.2.1  | Industry-validated implementations (including libraries and hardware-accelerated…     | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.2.2  | The application is designed with crypto agility such that random number,…             | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.2.3  | All cryptographic primitives utilize a minimum of 128-bits of security based on the…  | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.3.1  | Insecure block modes (e.g., ECB) and weak padding schemes (e.g., PKCS#1 v1.5) are…    | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.3.2  | Only approved ciphers and modes such as AES with GCM are used.                        | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.3.3  | Encrypted data is protected against unauthorized modification preferably by using an… | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.4.1  | Only approved hash functions are used for general cryptographic use cases, including… | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.4.2  | Passwords are stored using an approved, computationally intensive, key derivation…    | no: no passwords (FR-3)                                                             | –             | –                            |
| v5.0.0-11.4.3  | Hash functions used in digital signatures, as part of data authentication or data…    | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.4.4  | The application uses approved key derivation functions with key stretching…           | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.5.1  | All random numbers and strings which are intended to be non-guessable must be…        | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-11.6.1  | Only approved cryptographic algorithms and modes of operation are used for key…       | yes                                                                                 | inspection    | missing (CR-28)              |
| v5.0.0-12.1.1  | Only the latest recommended versions of the TLS protocol are enabled, such as TLS…    | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.1.2  | Only recommended cipher suites are enabled, with the strongest cipher suites set as…  | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.1.3  | The application validates that mTLS client certificates are trusted before using the… | no: no mutual TLS client certificates                                               | –             | –                            |
| v5.0.0-12.2.1  | TLS is used for all connectivity between a client and external facing, HTTP-based…    | yes                                                                                 | test          | NFR-9                        |
| v5.0.0-12.2.2  | External facing services use publicly trusted TLS certificates.                       | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.3.1  | An encrypted protocol such as TLS is used for all inbound and outbound connections…   | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.3.2  | TLS clients validate certificates received before communicating with a TLS server.    | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.3.3  | TLS or another appropriate transport encryption mechanism used for all connectivity…  | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-12.3.4  | TLS connections between internal services use trusted certificates. Where internally… | yes                                                                                 | test          | missing (CR-27)              |
| v5.0.0-13.1.1  | All communication needs for the application are documented. This must include…        | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-13.2.1  | Communications between backend application components that don't support the…         | yes                                                                                 | inspection    | AD-21                        |
| v5.0.0-13.2.2  | Communications between backend application components, including local or operating…  | yes                                                                                 | inspection    | AD-6                         |
| v5.0.0-13.2.3  | If a credential has to be used for service authentication, the credential being used… | yes                                                                                 | inspection    | missing (CR-27)              |
| v5.0.0-13.2.4  | An allowlist is used to define the external resources or systems with which the…      | yes                                                                                 | inspection    | FR-25, FR-81, TH-21          |
| v5.0.0-13.2.5  | The web or application server is configured with an allowlist of resources or…        | yes                                                                                 | inspection    | missing (CR-27)              |
| v5.0.0-13.3.1  | A secrets management solution, such as a key vault, is used to securely create,…      | yes                                                                                 | inspection    | AD-8                         |
| v5.0.0-13.3.2  | Access to secret assets adheres to the principle of least privilege.                  | yes                                                                                 | inspection    | TH-22                        |
| v5.0.0-13.4.1  | The application is deployed either without any source control metadata, including…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-13.4.2  | Debug modes are disabled for all components in production environments to prevent…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-13.4.3  | Web servers do not expose directory listings to clients unless explicitly intended.   | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-13.4.4  | Using the HTTP TRACE method is not supported in production environments, to avoid…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-13.4.5  | Documentation (such as for internal APIs) and monitoring endpoints are not exposed…   | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-14.1.1  | All sensitive data created and processed by the application has been identified and…  | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-14.1.2  | All sensitive data protection levels have a documented set of protection…             | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-14.2.1  | Sensitive data is only sent to the server in the HTTP message body or header fields,… | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-14.2.2  | The application prevents sensitive data from being cached in server components, such… | yes                                                                                 | inspection    | missing (CR-26)              |
| v5.0.0-14.2.3  | Defined sensitive data is not sent to untrusted parties (e.g., user trackers) to…     | yes                                                                                 | inspection    | TH-20                        |
| v5.0.0-14.2.4  | Controls around sensitive data related to encryption, integrity verification,…        | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-14.3.1  | Authenticated data is cleared from client storage, such as the browser DOM, after…    | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-14.3.2  | The application sets sufficient anti-caching HTTP response header fields (i.e.,…      | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-14.3.3  | Data stored in browser storage (such as localStorage, sessionStorage, IndexedDB, or…  | yes                                                                                 | test          | missing (CR-26)              |
| v5.0.0-15.1.1  | Application documentation defines risk based remediation time frames for 3rd party…   | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-15.1.2  | An inventory catalog, such as software bill of materials (SBOM), is maintained of…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.1.3  | The application documentation identifies functionality which is time-consuming or…    | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-15.2.1  | The application only contains components which have not breached the documented…      | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.2.2  | The application has implemented defenses against loss of availability due to…         | yes                                                                                 | test          | TH-14, TH-16, P-1            |
| v5.0.0-15.2.3  | The production environment only includes functionality that is required for the…      | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.1  | The application only returns the required subset of fields from a data object. For…   | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.2  | Where the application backend makes calls to external URLs, it is configured to not…  | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.3  | The application has countermeasures to protect against mass assignment attacks by…    | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.4  | All proxying and middleware components transfer the user's original IP address…       | yes                                                                                 | inspection    | P-26                         |
| v5.0.0-15.3.5  | The application explicitly ensures that variables are of the correct type and…        | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.6  | JavaScript code is written in a way that prevents prototype pollution, for example,…  | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-15.3.7  | The application has defenses against HTTP parameter pollution attacks, particularly…  | yes                                                                                 | inspection    | missing (CR-31)              |
| v5.0.0-16.1.1  | An inventory exists documenting the logging performed at each layer of the…           | yes                                                                                 | inspection    | missing (CR-25)              |
| v5.0.0-16.2.1  | Each log entry includes necessary metadata (such as when, where, who, what) that…     | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.2.2  | Time sources for all logging components are synchronized, and that timestamps in…     | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.2.3  | The application only stores or broadcasts logs to the files and services that are…    | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.2.4  | Logs can be read and correlated by the log processor that is in use, preferably by…   | yes                                                                                 | inspection    | Logging concern (JSON lines) |
| v5.0.0-16.2.5  | When logging sensitive data, the application enforces logging based on the data's…    | yes                                                                                 | test          | TH-5                         |
| v5.0.0-16.3.1  | All authentication operations are logged, including successful and unsuccessful…      | yes                                                                                 | test          | missing (CR-29)              |
| v5.0.0-16.3.2  | Failed authorization attempts are logged. For L3, this must include logging all…      | yes                                                                                 | test          | missing (CR-29)              |
| v5.0.0-16.3.3  | The application logs the security events that are defined in the documentation and…   | yes                                                                                 | test          | missing (CR-29)              |
| v5.0.0-16.3.4  | The application logs unexpected errors and security control failures such as backend… | yes                                                                                 | test          | missing (CR-29)              |
| v5.0.0-16.4.1  | All logging components appropriately encode data to prevent log injection.            | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.4.2  | Logs are protected from unauthorized access and cannot be modified.                   | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.4.3  | Logs are securely transmitted to a logically separate system for analysis,…           | yes                                                                                 | inspection    | missing (CR-29)              |
| v5.0.0-16.5.1  | A generic message is returned to the consumer when an unexpected or…                  | yes                                                                                 | test          | AD-10 error model            |
| v5.0.0-16.5.2  | The application continues to operate securely when external resource access fails,…   | yes                                                                                 | test          | TH-17, FR-52                 |
| v5.0.0-16.5.3  | The application fails gracefully and securely, including when an exception occurs,…   | yes                                                                                 | test          | TH-17                        |
| v5.0.0-17.1.1  | The Traversal Using Relays around NAT (TURN) service only allows access to IP…        | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.2.1  | The key for the Datagram Transport Layer Security (DTLS) certificate is managed and…  | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.2.2  | The media server is configured to use and support approved Datagram Transport Layer…  | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.2.3  | Secure Real-time Transport Protocol (SRTP) authentication is checked at the media…    | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.2.4  | The media server is able to continue processing incoming media traffic when…          | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.3.1  | The signaling server is able to continue processing legitimate incoming signaling…    | no: no WebRTC                                                                       | –             | –                            |
| v5.0.0-17.3.2  | The signaling server is able to continue processing legitimate signaling messages…    | no: no WebRTC                                                                       | –             | –                            |

### WCAG 2.2, level AA

Every level A and AA success criterion is listed. NFR-12 sets zero failures at level AA.

| ID          | Success criterion                         | Applies                                                                 | Method        | Covered by      |
| ----------- | ----------------------------------------- | ----------------------------------------------------------------------- | ------------- | --------------- |
| WCAG-1.1.1  | Non-text Content                          | yes                                                                     | inspection    | NFR-12, UX-6    |
| WCAG-1.2.1  | Audio-only and Video-only (Prerecorded)   | no: no time-based media                                                 | –             | –               |
| WCAG-1.2.2  | Captions (Prerecorded)                    | no: no time-based media                                                 | –             | –               |
| WCAG-1.2.3  | Audio Description or Media Alternative    | no: no time-based media                                                 | –             | –               |
| WCAG-1.2.4  | Captions (Live)                           | no: no time-based media                                                 | –             | –               |
| WCAG-1.2.5  | Audio Description (Prerecorded)           | no: no time-based media                                                 | –             | –               |
| WCAG-1.3.1  | Info and Relationships                    | yes                                                                     | inspection    | NFR-12, UX-13   |
| WCAG-1.3.2  | Meaningful Sequence                       | yes                                                                     | inspection    | NFR-12          |
| WCAG-1.3.3  | Sensory Characteristics                   | yes                                                                     | inspection    | NFR-12          |
| WCAG-1.3.4  | Orientation                               | yes                                                                     | test          | NFR-12, UX-18   |
| WCAG-1.3.5  | Identify Input Purpose                    | yes                                                                     | test          | NFR-12          |
| WCAG-1.4.1  | Use of Color                              | yes                                                                     | test          | UX-6            |
| WCAG-1.4.2  | Audio Control                             | no: no audio plays                                                      | –             | –               |
| WCAG-1.4.3  | Contrast (Minimum)                        | yes                                                                     | test          | NFR-12          |
| WCAG-1.4.4  | Resize Text                               | yes                                                                     | test          | NFR-12          |
| WCAG-1.4.5  | Images of Text                            | yes                                                                     | inspection    | NFR-12          |
| WCAG-1.4.10 | Reflow                                    | yes                                                                     | test          | UX-18           |
| WCAG-1.4.11 | Non-text Contrast                         | yes                                                                     | test          | NFR-12          |
| WCAG-1.4.12 | Text Spacing                              | yes                                                                     | test          | NFR-12          |
| WCAG-1.4.13 | Content on Hover or Focus                 | yes                                                                     | demonstration | NFR-12          |
| WCAG-2.1.1  | Keyboard                                  | yes                                                                     | demonstration | UX-13           |
| WCAG-2.1.2  | No Keyboard Trap                          | yes                                                                     | demonstration | UX-13           |
| WCAG-2.1.4  | Character Key Shortcuts                   | no: no single-character shortcuts exist                                 | –             | –               |
| WCAG-2.2.1  | Timing Adjustable                         | no: no user-facing time limit under 20 hours; sessions last days (P-19) | –             | –               |
| WCAG-2.2.2  | Pause, Stop, Hide                         | yes                                                                     | demonstration | missing (CR-32) |
| WCAG-2.3.1  | Three Flashes or Below Threshold          | no: no flashing content                                                 | –             | –               |
| WCAG-2.4.1  | Bypass Blocks                             | yes                                                                     | demonstration | NFR-12          |
| WCAG-2.4.2  | Page Titled                               | yes                                                                     | inspection    | NFR-12          |
| WCAG-2.4.3  | Focus Order                               | yes                                                                     | demonstration | UX-13           |
| WCAG-2.4.4  | Link Purpose (In Context)                 | yes                                                                     | inspection    | NFR-12          |
| WCAG-2.4.5  | Multiple Ways                             | yes                                                                     | inspection    | FR-67, UX-10    |
| WCAG-2.4.6  | Headings and Labels                       | yes                                                                     | inspection    | UX-13           |
| WCAG-2.4.7  | Focus Visible                             | yes                                                                     | demonstration | UX-13           |
| WCAG-2.4.11 | Focus Not Obscured (Minimum)              | yes                                                                     | demonstration | NFR-12          |
| WCAG-2.5.1  | Pointer Gestures                          | yes                                                                     | demonstration | NFR-12          |
| WCAG-2.5.2  | Pointer Cancellation                      | yes                                                                     | test          | NFR-12          |
| WCAG-2.5.3  | Label in Name                             | yes                                                                     | test          | UX-13           |
| WCAG-2.5.4  | Motion Actuation                          | no: no function uses device motion                                      | –             | –               |
| WCAG-2.5.7  | Dragging Movements                        | no: no function needs dragging                                          | –             | –               |
| WCAG-2.5.8  | Target Size (Minimum)                     | yes                                                                     | test          | NFR-12, UX-18   |
| WCAG-3.1.1  | Language of Page                          | yes                                                                     | inspection    | UX-14           |
| WCAG-3.1.2  | Language of Parts                         | yes                                                                     | inspection    | NFR-12          |
| WCAG-3.2.1  | On Focus                                  | yes                                                                     | demonstration | NFR-12          |
| WCAG-3.2.2  | On Input                                  | yes                                                                     | demonstration | NFR-12          |
| WCAG-3.2.3  | Consistent Navigation                     | yes                                                                     | inspection    | NFR-12          |
| WCAG-3.2.4  | Consistent Identification                 | yes                                                                     | inspection    | NFR-12          |
| WCAG-3.2.6  | Consistent Help                           | yes                                                                     | inspection    | missing (CR-19) |
| WCAG-3.3.1  | Error Identification                      | yes                                                                     | demonstration | UX-9, UX-12     |
| WCAG-3.3.2  | Labels or Instructions                    | yes                                                                     | inspection    | UX-13           |
| WCAG-3.3.3  | Error Suggestion                          | yes                                                                     | demonstration | UX-9            |
| WCAG-3.3.4  | Error Prevention (Legal, Financial, Data) | yes                                                                     | demonstration | UX-8, UX-5      |
| WCAG-3.3.7  | Redundant Entry                           | yes                                                                     | demonstration | UX-3            |
| WCAG-3.3.8  | Accessible Authentication (Minimum)       | yes                                                                     | demonstration | UX-1, FR-3      |
| WCAG-4.1.2  | Name, Role, Value                         | yes                                                                     | test          | NFR-12          |
| WCAG-4.1.3  | Status Messages                           | yes                                                                     | demonstration | UX-13           |

### Core Web Vitals

Measured on real page loads, 75th percentile.

| ID      | Requirement                                                             | Applies | Method | Covered by      |
| ------- | ----------------------------------------------------------------------- | ------- | ------ | --------------- |
| CWV-LCP | Largest Contentful Paint at most 2.5 s, 75th percentile of page loads   | yes     | test   | missing (CR-33) |
| CWV-INP | Interaction to Next Paint at most 200 ms, 75th percentile of page loads | yes     | test   | missing (CR-33) |
| CWV-CLS | Cumulative Layout Shift at most 0.1, 75th percentile of page loads      | yes     | test   | missing (CR-33) |

### Twelve-Factor

| ID       | Requirement                                                     | Applies | Method     | Covered by                          |
| -------- | --------------------------------------------------------------- | ------- | ---------- | ----------------------------------- |
| 12F-I    | Codebase: one codebase tracked in version control, many deploys | yes     | inspection | AD-17                               |
| 12F-II   | Dependencies: declared explicitly and isolated                  | yes     | inspection | missing (CR-31)                     |
| 12F-III  | Config: stored in the environment                               | yes     | inspection | Configuration concern, Environments |
| 12F-IV   | Backing services: treated as attached resources                 | yes     | inspection | AD-15, AD-3                         |
| 12F-V    | Build, release, run: strictly separated stages                  | yes     | inspection | AD-17, Releases                     |
| 12F-VI   | Processes: stateless, state in backing services                 | yes     | inspection | AD-14, AD-3                         |
| 12F-VII  | Port binding: services exported by port                         | yes     | inspection | AD-16                               |
| 12F-VIII | Concurrency: scale out by process type                          | yes     | analysis   | AD-1, AD-4, NFR-18                  |
| 12F-IX   | Disposability: fast start, graceful stop                        | yes     | test       | Releases, AD-4                      |
| 12F-X    | Dev/prod parity: environments kept alike                        | yes     | inspection | Environments                        |
| 12F-XI   | Logs: event streams to standard output                          | yes     | inspection | Logging concern                     |
| 12F-XII  | Admin processes: one-off tasks run as processes                 | yes     | inspection | AD-22 migration step                |

### GDPR

Obligations of a controller serving users in the EEA: the principles of art. 5, the rights of arts. 12 to 22 that the product serves, and the obligations that shape the design.

| ID         | Requirement                                                                     | Applies                                                                                                      | Method        | Covered by                        |
| ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------- | --------------------------------- |
| GDPR-5-1-a | Art. 5(1)(a) Lawfulness, fairness and transparency: notice of what is processed | yes                                                                                                          | demonstration | FR-93                             |
| GDPR-6     | Art. 6 A lawful basis for each processing purpose is chosen and recorded        | yes                                                                                                          | inspection    | missing (CR-36)                   |
| GDPR-5-1-b | Art. 5(1)(b) Purpose limitation: data used only for the stated purposes         | yes                                                                                                          | inspection    | FR-93, TH-20                      |
| GDPR-5-1-c | Art. 5(1)(c) Data minimisation: only what the purpose needs                     | yes                                                                                                          | inspection    | TH-20, BR-28                      |
| GDPR-5-1-d | Art. 5(1)(d) Accuracy: data can be corrected                                    | yes                                                                                                          | demonstration | FR-6, FR-20                       |
| GDPR-5-1-e | Art. 5(1)(e) Storage limitation: data removed after its retention               | yes                                                                                                          | test          | BR-20, BR-24, NFR-17, FR-89       |
| GDPR-5-1-f | Art. 5(1)(f) Integrity and confidentiality                                      | yes                                                                                                          | test          | NFR-7, NFR-8, NFR-9, TH-6         |
| GDPR-5-2   | Art. 5(2) Accountability: compliance can be shown (records, assessment)         | yes                                                                                                          | inspection    | missing (CR-36)                   |
| GDPR-12    | Art. 12 Requests answered in one month, free of charge                          | yes                                                                                                          | inspection    | missing (CR-34)                   |
| GDPR-13    | Art. 13 Information given when data is collected                                | yes                                                                                                          | demonstration | FR-93                             |
| GDPR-15    | Art. 15 Right of access: a copy of the user's data                              | yes                                                                                                          | test          | missing (CR-34)                   |
| GDPR-16    | Art. 16 Right to rectification                                                  | yes                                                                                                          | demonstration | FR-6, FR-20                       |
| GDPR-17    | Art. 17 Right to erasure                                                        | yes                                                                                                          | test          | FR-7, BR-24, NFR-17               |
| GDPR-18    | Art. 18 Right to restriction of processing                                      | yes                                                                                                          | demonstration | FR-22, FR-74                      |
| GDPR-20    | Art. 20 Right to portability: data in a machine-readable form                   | yes                                                                                                          | test          | missing (CR-34)                   |
| GDPR-21    | Art. 21 Right to object                                                         | yes                                                                                                          | inspection    | missing (CR-36)                   |
| GDPR-22    | Art. 22 Automated individual decisions                                          | no: agents act on the user's behalf; the platform makes no decision with legal or similar effect on a person | –             | –                                 |
| GDPR-25    | Art. 25 Data protection by design and default                                   | yes                                                                                                          | analysis      | TH-20, BR-28, AD-2                |
| GDPR-28    | Art. 28 Processor terms with the model service and hosting                      | yes                                                                                                          | inspection    | missing (CR-8)                    |
| GDPR-32    | Art. 32 Security of processing                                                  | yes                                                                                                          | test          | NFR-7, NFR-8, NFR-9, NFR-10, TH-6 |
| GDPR-33    | Art. 33 and 34 Breach detection, notification and record                        | yes                                                                                                          | inspection    | missing (CR-35)                   |
| GDPR-44    | Art. 44 to 46 Transfers outside the EEA (model service region)                  | yes                                                                                                          | inspection    | missing (CR-8)                    |

Reviewed against: 7c46060
