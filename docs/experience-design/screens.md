One section per surface: wireframe where layout matters, then content, actions, the four states of PAT-7, the data it needs from the interface contract (IF-5) and its narrow-screen layout (UX-18). Wireframes show order, grouping and content, not size or style. Example text is working copy. Every user surface uses the type roles (DS-1), the spacing scale (DS-2), the color roles and focus indicator (DS-3, DS-4) and the primary navigation (DS-19); the elements listed per screen are the ones specific to it.

## Screen for SRF-1 Sign-in

```
+--------------------------------------------+
| Agent Platform                             |
| Describe a chore. An agent does it.        |
|                                            |
| [Continue with <provider>]                 |
| [Continue with <provider>]                 |
|                                            |
| ~ reason for the last failure, if any ~    |
+--------------------------------------------+
```

- Content: product name, one sentence, one button per identity provider, a region for the last failure reason (UX-1).
- Actions: choose a provider. No password field.
- States: loading while redirecting; error shows the reason from the [content](content.md) section (FR-5, FR-8); empty does not occur; partial does not occur.
- Data: none before sign-in.
- Narrow: single column, buttons full width. Elements: DS-5, DS-12.

## Screen for SRF-2 Dashboard

```
+----------------------------------------------------------+
| Dashboard                       [Create agent]   <Notes 2> |
+----------------------------------------------------------+
| Needs attention                                          |
|  *Failed*  Inbox summary    Access to Mail stopped       |
|            [Reconnect Mail]                              |
|  *Needs connection*  Weekly report   [Connect Chat]      |
+----------------------------------------------------------+
| Counts for the period: Completed 12 | Failed 1 | Running 0 | Skipped 2 |
| Agents with a schedule: 4                                |
+----------------------------------------------------------+
| Briefing                                                 |
|  Generated from your recent runs ...                     |
+----------------------------------------------------------+
| Latest results            | Upcoming runs                |
|  Inbox summary, today     |  Weekly report, Mon 09:00    |
+----------------------------------------------------------+
```

- Content, in this order (PAT-8): needing attention, counts and number of active agents with a schedule, briefing, latest results, upcoming runs (UX-10). Every item links to its agent or run.
- Actions: Create agent, open an item, open notifications (PAT-14).
- States: loading uses placeholders (DS-18); empty is the first-run state with the create action (FR-65); error shows a retry; partial shows an error only in the failed section (PAT-7).
- Data: dashboard summary, notifications, live account updates.
- Narrow: one column in the same order; counts wrap onto two lines. Elements: DS-8, DS-9, DS-16, DS-17.

## Screen for SRF-3 Create agent

```
+------------------------------------------------+
| Create agent                                   |
| What should the agent do?                      |
| {Describe the chore, including when ...      } |
|                                                |
| Examples: <Summarize my inbox every morning>   |
| [Continue]                                     |
+------------------------------------------------+

+------------------------------------------------+
| Question 2 of at most 5                        |
| Which calendar do you use?                     |
| (Calendar A)  (Calendar B)  (Other: {     })   |
| [Back]                        [Continue]       |
+------------------------------------------------+
```

- Content: a prompt field with examples, then one clarification question at a time (PAT-1), then progress while generating (PAT-2) (UX-2, UX-3, UX-4). The limit in the question counter comes from the clarification limit (P-3).
- Actions: Continue is unavailable while the field is empty; Back; Cancel while generating.
- States: loading while the first question or draft is prepared; error keeps prompt and answers with Retry (FR-15); quota refusal uses PAT-11; empty is the blank prompt.
- Data: creation sessions (submit, next question, answer, draft), progress and cancel (CR-13).
- Narrow: single column, options stacked. Elements: DS-6, DS-7, DS-13.

## Screen for SRF-4 Draft review

```
+-------------------------------------------------+
| Review your agent             [Save] [Discard]  |
| Name {Inbox summary}   Image [Change]           |
| Description {...}                               |
| Objective {...}                                 |
| Instructions {...}                              |
| Skills                                          |
|   Read mail   [Remove]                          |
|   Post to chat [Remove]        [Add skill]      |
| Required apps                                   |
|   Mail  *Connected*                             |
|   Chat  *Not connected*  [Connect Chat]         |
| Output format: sections in order                |
|   Summary (text)  Items (list)  [Add section]   |
| Schedule  <PAT-9 schedule picker>               |
+-------------------------------------------------+
```

- Content: all fields of the draft, assumptions the platform made, unsupported apps named (FR-12, FR-14) (UX-5).
- Actions: edit in place, add or remove skills and output sections with buttons, connect apps, save, discard. Leaving with unsaved changes asks first (PAT-3, PAT-6).
- States: saving; error marks fields and moves focus; empty fields are marked on save.
- Data: creation session draft, catalog actions per app, connection status.
- Narrow: sections stacked; Save and Discard at the top and repeated at the end. Elements: DS-6, DS-7, DS-8, DS-14.

## Screen for SRF-5 Agents list

- Content: one card per agent with image, name, status, schedule summary, last run status and a needs-connection indicator (FR-19) (UX-6).
- Actions: open, run now, pause or resume, Create agent.
- States: empty shows the create action; loading placeholders; error with retry.
- Data: agents with status and last run.
- Narrow: cards stacked. Elements: DS-9, DS-8.

## Screen for SRF-6 Agent detail

```
+--------------------------------------------------+
| Inbox summary  *Active*  [Run now] [Pause] [More] |
| Next run: Mon 09:00        Last run: *Completed*  |
+--------------------------------------------------+
| Objective / Instructions / Output format   [Edit] |
| Skills and apps   Mail *Connected*  Chat *Needs*  |
| Schedule  Weekly Mon, Wed 09:00      [Change]     |
| Versions  <read only list>   Chat  <open chat>    |
| Recent runs  <list, link to all runs>             |
+--------------------------------------------------+
```

- Content: status, next due time and last scheduled outcome (FR-40), configuration, skills with their apps, schedule, versions, recent runs, a browsing skill's allowed sites (FR-81) (UX-8, UX-11).
- Actions: Run now (refusals per PAT-11), Pause or Resume, Edit, change schedule (PAT-9), Delete under More with confirmation (PAT-6), open chat.
- States: error with retry; partial when recent runs fail to load; paused and needs connection are shown as statuses (PAT-4).
- Data: agent, versions, schedule, runs, connections.
- Narrow: sections stacked with a jump list at the top. Elements: DS-5, DS-8, DS-9, DS-14.

## Screen for SRF-7 Agent chat

- Content: message list, text field, Send; a short line stating chat only reads from apps (PAT-10) (UX-12).
- Actions: send, retry a failed send, Run action in a decline message.
- States: loading earlier messages; empty shows example questions; error per message.
- Data: chat thread and messages, replies streamed.
- Narrow: field fixed at the bottom without covering the focused message. Elements: DS-6, DS-12.

## Screen for SRF-8 Runs list

- Content: runs for one agent or all, each with start cause, times, status and configuration version (FR-49); skipped runs show their cause and consecutive identical skips are grouped (Q-15 in the design).
- Actions: filter by status, open a run.
- States: empty explains that runs appear here; loading placeholders; error with retry.
- Data: runs with filters, cursor paging.
- Narrow: a stacked card per run. Elements: DS-10, DS-8.

## Screen for SRF-9 Run detail

```
+--------------------------------------------------+
| Inbox summary  run of Mon 09:00   *Failed*       |
| Started by: schedule   Configuration version 3   |
+--------------------------------------------------+
| What happened                                    |
|  Access to Mail stopped working during this run. |
|  [Reconnect Mail]   <Run again>                  |
+--------------------------------------------------+
| Result (sections in output format order)         |
|  Summary: ...                                    |
|  Items: <list>      Output references: <links>   |
+--------------------------------------------------+
| Events ~ live ~            [Stop auto-scroll]    |
|  09:00:02 Read mail ... ok                       |
|  09:00:09 Post to chat ... refused               |
+--------------------------------------------------+
```

- Content: header, failure panel when failed (PAT-5), result as typed sections and output references (FR-53, FR-55, FR-56), events live, visited addresses for browsing runs (FR-78) (UX-7).
- Actions: the failure panel's primary action, run again, stop auto-scroll, cancel while queued or running.
- States: queued and running show the timeline growing; stream interrupted uses PAT-15; result absent for failed runs; long sections are collapsed with an expand control (CR-18).
- Data: run, events after a cursor with live stream, result.
- Narrow: panel first, then result, then events; event rows wrap. Elements: DS-15, DS-20, DS-8, DS-12.

## Screen for SRF-10 Apps

```
+--------------------------------------------------+
| Apps                                             |
| Mail      *Connected*       [Disconnect Mail]    |
| Chat      *Expired*         [Reconnect Chat]     |
| Calendar  *Not connected*   [Connect Calendar]   |
+--------------------------------------------------+
```

- Content: every catalog app with its status, its actions and the agents that use it (FR-25) (UX-17).
- Actions: one primary action per app (PAT-12). Disconnect confirms (PAT-6).
- States: loading; error with retry; returning from authorization shows a banner.
- Data: catalog and connections.
- Narrow: one app per card. Elements: DS-9, DS-8, DS-5.

## Screen for SRF-11 Plan and account

- Content: plan name, usage meters with numbers for agents and runs this month and the reset time (FR-68), timezone with a Change control, a separate section for deleting the account (UX-15, UX-8).
- Actions: change timezone (schedules adjust, FR-6), delete account with confirmation naming consequences (PAT-6).
- States: error with retry.
- Data: plan, usage, account.
- Narrow: stacked. Elements: DS-17, DS-6, DS-11.

## Screen for SRF-12 Notifications

- Content: items until the related run is viewed, each stating what happened and which agent (PAT-14) (FR-28, FR-66).
- Actions: open an item, which marks it viewed.
- States: empty says nothing needs attention; error with retry.
- Data: notifications (CR-16).
- Narrow: a full-screen list with a Close control. Elements: DS-12, DS-9.

## Screen for SRF-13 Operator console

- Content: service view with the share of runs started on time, failures by reason and queue depth (FR-72); account lookup by metadata; account metadata and failure reasons without content (FR-73); suspend and reinstate with a reason (PAT-13); audit trail (FR-75) (UX-16).
- Actions: look up, suspend, reinstate, disable an app.
- States: empty lookup prompt; error with retry; no result found.
- Data: operator resources of the contract (IF-6).
- Narrow: stacked; used mainly on wide screens but works narrow. Elements: DS-10, DS-5, DS-11.
