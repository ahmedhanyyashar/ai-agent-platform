States and transitions of each stateful entity. "Needs connection" is a flag on an agent (BR-4), not a state. Terminal run states are immutable (BR-9).

## Agent (ENT-2)

| From             | Trigger              | Guard              | To      | Effect                                                                                      |
| ---------------- | -------------------- | ------------------ | ------- | ------------------------------------------------------------------------------------------- |
| none             | User saves a draft   | BR-5, BR-13, BR-17 | Active  | Configuration version 1 recorded (BR-10)                                                    |
| Active           | User pauses          | none               | Paused  | No new runs start (BR-7); queued runs are cancelled and a run in progress continues (BR-30) |
| Paused           | User resumes         | BR-25              | Active  | Next due time recalculated from now; no missed runs are made up (BR-15)                     |
| Active or Paused | User deletes         | User confirms      | removed | Active run cancelled; schedule, runs, results, chat removed (BR-11)                         |
| Active or Paused | User edits and saves | BR-5               | same    | New configuration version (BR-10)                                                           |

## Run (ENT-7)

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

## Connection (ENT-5)

| From                          | Trigger                    | Guard | To        | Effect                                           |
| ----------------------------- | -------------------------- | ----- | --------- | ------------------------------------------------ |
| none                          | User authorizes an app     | BR-26 | Connected | Dependent agents leave needs-connection          |
| Connected                     | Authorization lapses       | none  | Expired   | Dependent agents become needs-connection (BR-12) |
| Connected                     | App or user revokes access | none  | Revoked   | Dependent agents become needs-connection (BR-12) |
| Expired or Revoked            | User reauthorizes          | BR-26 | Connected | Dependent agents leave needs-connection          |
| Connected, Expired or Revoked | User disconnects           | none  | removed   | Dependent agents become needs-connection (BR-12) |

## Schedule (ENT-6)

| From                  | Trigger                          | Guard | To          | Effect                         |
| --------------------- | -------------------------------- | ----- | ----------- | ------------------------------ |
| Manual only           | User sets a schedule             | BR-27 | Scheduled   | Next due computed (BR-14)      |
| Scheduled             | User clears the schedule         | none  | Manual only | Nothing further (FR-39)        |
| Scheduled (recurring) | A due run is queued or skipped   | none  | Scheduled   | Next due computed (BR-14)      |
| Scheduled (once)      | The due run is queued or skipped | none  | Finished    | Nothing further (FR-35, FR-36) |
| Finished              | User sets a new schedule         | BR-27 | Scheduled   | Next due computed              |

## Creation session (ENT-10)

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

## Account (ENT-1)

| From                | Trigger                     | Guard        | To        | Effect                                                                                                          |
| ------------------- | --------------------------- | ------------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| none                | First successful sign-in    | none         | Active    | Default plan and detected timezone set (FR-2)                                                                   |
| none                | Try the demo                | BR-33, BR-34 | Active    | Demo account with a sample workspace and no identity; sign-in limits per address and platform-wide (P-24, P-25) |
| Active              | Demo lifetime passes (P-18) | none         | Removed   | Removed by the deletion pipeline without a request (BR-24)                                                      |
| Active              | Operator suspends           | BR-25, BR-30 | Suspended | Sign-in refused; no runs start; queued runs cancelled                                                           |
| Suspended           | Operator reinstates         | none         | Active    | Schedules resume with next due recalculated (FR-74)                                                             |
| Active or Suspended | User requests deletion      | BR-30        | Removed   | Queued and running runs cancelled; all data removed within the deletion deadline (P-6, BR-24)                   |

Reviewed against: 7c46060
