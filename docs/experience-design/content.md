All interface text is English (UX-14, A-10). Labels use the glossary's terms and never its avoided words. Text in braces is filled in at display time.

## Voice

- Plain and direct, in the active voice. Say what happened, why when it is known, and what to do next.
- No blame, no jargon, no exclamation marks. Sentence case for labels and headings.
- Buttons are a verb and, where it helps, an object: "Reconnect Mail", "Delete agent and its history".
- Times use the user's timezone and clock convention. Recent times are also given exactly, so nothing depends on hovering.
- Numbers come with a label: "Failed 1", never an icon alone.

## Status vocabulary

One vocabulary for every surface (PAT-4). The icon is named by meaning; each is shown with its text.

| Subject    | State            | Label                     | Icon meaning      |
| ---------- | ---------------- | ------------------------- | ----------------- |
| Agent      | active           | Active                    | check             |
| Agent      | paused           | Paused                    | pause             |
| Agent      | needs connection | Needs connection          | plug with warning |
| Run        | queued           | Queued                    | clock             |
| Run        | running          | Running                   | activity          |
| Run        | completed        | Completed                 | check             |
| Run        | failed           | Failed                    | cross             |
| Run        | partly completed | Partly completed          | warning           |
| Run        | cancelled        | Cancelled                 | stop              |
| Run        | skipped          | Skipped                   | skip              |
| Connection | connected        | Connected                 | check             |
| Connection | expired          | Needs reconnecting        | plug with warning |
| Connection | revoked          | Revoked                   | cross             |
| Connection | none             | Not connected             | plug              |
| Schedule   | manual only      | Manual only               | hand              |
| Schedule   | scheduled        | Scheduled, next {time}    | calendar          |
| Schedule   | finished         | Finished                  | check             |
| Draft      | clarifying       | Waiting for your answer   | question          |
| Draft      | generating       | Building your agent       | activity          |
| Draft      | ready            | Draft ready               | check             |
| Draft      | failed           | Could not build the draft | cross             |
| Account    | active           | Active                    | check             |
| Account    | suspended        | Suspended                 | pause             |

## Run steps and results

A step is a sentence in the person's words: what the agent did, to which item, in which app, with a short plain detail (CR-21): "Read 14 new messages in Mail", "Posted the report to #team in Chat". A running step uses the present ("Reading Meeting notes"); a waiting step names what comes next. A step that failed says what could not be done and, when an app caused it, names the app ("Could not post to #team in Chat"). Identifiers, action names and versions appear only behind Details. A result card's footer is one line of what the agent did; the briefing on the home is one sentence that counts runs only to say whether anything needs the person.

## Failed runs

Reason code, message and next action (FR-47, UX-7).

| Reason code                | Message                                                                                                                          | Next action                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| timed_out                  | This run was stopped because it took too long.                                                                                   | Run again, or edit the instructions   |
| invalid_result             | The agent finished, but its result did not contain every section of the output format.                                           | Run again, or edit the output format  |
| connection_invalid         | {app} stopped accepting the agent's access at {time}. This is a connection problem, not a problem with the agent's instructions. | Reconnect {app}                       |
| app_error                  | {app} returned a problem: {detail}                                                                                               | Run again                             |
| app_error, unknown outcome | {app} did not confirm whether the last action finished, so the platform did not repeat it.                                       | Check {app}, then run again if needed |
| service_error              | A service the platform depends on was unavailable.                                                                               | Run again later                       |

## Skipped runs and refused requests

Causes have no reason codes yet (CR-15). The first column is the cause.

| Cause              | Shown on a skipped run                                          | Shown when a user asks to run                                               |
| ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Agent paused       | Skipped because the agent was paused.                           | This agent is paused. Resume it to run.                                     |
| Needs connection   | Skipped because {app} is not connected.                         | {app} is not connected. Connect it to run.                                  |
| Another run active | Skipped because the previous run was still going.               | A run is already in progress.                                               |
| Over quota         | Skipped because the runs quota was reached.                     | You have used {use} of {limit} runs this month. The quota resets on {date}. |
| Account suspended  | Skipped because the account is suspended.                       | This account is suspended.                                                  |
| Missed             | Not started in time, so it was skipped and will not be made up. | Not applicable                                                              |

## Quota refusals

| Situation                          | Message                                                                                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Agents quota reached when creating | You have reached the agents quota of your plan ({use} of {limit}). Delete an agent to create another. |
| Runs quota reached                 | You have used {use} of {limit} runs this month. The quota resets on {date}.                           |

## Sign-in

| Situation            | Message                                                                          |
| -------------------- | -------------------------------------------------------------------------------- |
| Cancelled            | Sign-in was cancelled. Choose a provider to try again.                           |
| Provider failed      | {provider} could not sign you in. Try again or use another provider.             |
| Account suspended    | This account is suspended.                                                       |
| Provider unavailable | Sign-in with {provider} is unavailable. Try again later or use another provider. |
| Identity not allowed | This identity has no account yet. You can try the demo instead.                  |
| Demo rate limit      | Too many demo sign-ins from this address. Try again later.                       |
| Demo full            | The demo is full right now. Try again later.                                     |
| Sign-ups paused      | Sign-ups are paused while support catches up. Try again later.                   |
| Demo connection      | Demo accounts use the sample apps and cannot connect real apps.                  |

## Creation and editing

| Situation                    | Message                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------- |
| Draft could not be built     | We could not build the draft. Your description and answers are kept. Try again. |
| App not supported            | {app} is not supported yet, so the draft has no skill for it.                   |
| Required field empty         | Add {field} to save this agent.                                                 |
| Leaving with unsaved changes | You have changes that are not saved. Leave without saving, or stay and save.    |
| Schedule in the past         | Choose a date and time in the future.                                           |
| Schedule incomplete          | Choose how often and at what time.                                              |

## Connections

| Situation            | Message                                                                         |
| -------------------- | ------------------------------------------------------------------------------- |
| Connected            | {app} is connected.                                                             |
| Authorization denied | {app} was not connected because access was denied.                              |
| App unavailable      | {app} is unavailable. Try again later.                                          |
| Lost while idle      | {app} needs reconnecting. Agents that use it cannot run until you reconnect it. |

## Chat

| Situation            | Message                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------- |
| Write request        | In chat I can only read from your apps. To make this happen, run the agent.             |
| Connection not valid | I cannot read from {app} because {app} needs reconnecting. Reconnect {app} to continue. |

## System

| Situation                | Message                                                             |
| ------------------------ | ------------------------------------------------------------------- |
| Live updates interrupted | Live updates are interrupted. Reconnecting. Nothing is lost.        |
| Reconnected              | Live updates are back.                                              |
| Session expired          | Your session expired. Sign in again to continue where you left off. |
| Unexpected failure       | Something went wrong on our side. Try again.                        |

## Operator

| Situation             | Message                                                     |
| --------------------- | ----------------------------------------------------------- |
| Reason required       | Enter a reason to continue. It is saved in the audit trail. |
| Content not available | Content is not shown in the operator console.               |

Reviewed against: 7c46060
