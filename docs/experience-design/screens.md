One section per surface, the prose companion of its rendered preview: the content in priority order, the one primary action, every state, the data it needs from the interface contract (IF-5) and its narrow-screen layout (UX-18). The previews in [previews](previews/index.html) are the design; these specs say what each part is for. Every surface uses the theme in the [design system](design-system.md).

## Sign-in (SRF-1)

Serves top tasks T3. Preview: [sign-in.html](previews/sign-in.html).

### Content, in priority order

1. The promise in one sentence, then what agents do, in the person's words.
2. Try the demo, no sign-up, with what the demo holds and that it is deleted after 24 hours (P-18).
3. The sign-in providers, below an "or" rule.
4. A footer of plain links: Privacy and terms, Help.

### Primary action

Try the demo, no sign-up.

### States

- Sign in or try the demo.
- Demo sign-ups paused: a warning banner says the demo is full for the next hour; the providers stay.
- Session ended: a banner says the person was signed out after a long time away and unsaved edits are kept (PAT-15).
- A provider refused: the banner names the provider and offers the others.

### Data

None before sign-in; the demo limit and the provider list from configuration.

### Narrow screens

The same single 440 px column; the headline drops to the page-title size.

### Components

DS-5, DS-12, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Home (SRF-2)

Serves top tasks T1, T2, T5, T3 when empty. Preview: [dashboard.html](previews/dashboard.html).

### Content, in priority order

1. A greeting and the briefing sentence: how many agents ran and whether anything needs the person (PAT-8).
2. Needs you: one item per failed run, lost connection or near limit, each with its one fix (DS-25); "All clear" when empty.
3. Latest results: a result card per recent run, the useful part readable in place (PAT-16, CR-20).
4. Coming up: the next runs as a short timeline, with a warning on a run that cannot start.

### Primary action

The fix on the first needs-you item; with nothing to fix, opening the newest result.

### States

- Something needs you, with results.
- All clear, with results.
- First visit, no agents: the creation prompt and four templates (FR-65).
- Agents saved, no runs yet: the next run and Run now.
- Loading: skeletons in the final shape.
- One section could not load: that section's banner with Try again, the rest shown (PAT-7).

### Data

Dashboard summary with the first section of each latest result (CR-20), notifications, live account updates.

### Narrow screens

One column: briefing, Needs you, Latest results, then Coming up. The bottom bar replaces the sidebar.

### Components

DS-8, DS-9, DS-16, DS-18, DS-20, DS-21, DS-25, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Create agent (SRF-3)

Serves top tasks T3, T10. Preview: [create-agent.html](previews/create-agent.html).

### Content, in priority order

1. The question "What chore should an agent do for you?" and a large prompt field with an example.
2. A hint on what to say: what to read, what to produce and when.
3. Four templates, each saying what it delivers.

### Primary action

Create draft.

### States

- Describe the chore.
- A clarifying question: one at a time, options as a radio group with "Something else", Skip, and the original sentence above (PAT-1).
- Writing the draft: named stages with the current one live, and Cancel (PAT-2, DS-13, CR-13).
- Could not write a draft: the cause, the description kept, Try again.
- At the agent limit: the limit and the way out, before any typing (PAT-11).

### Data

Creation sessions: submit, next question, answer, draft; progress and cancel (CR-13).

### Narrow screens

The focused flow keeps its single column; options and templates stack.

### Components

DS-5, DS-6, DS-7, DS-12, DS-13, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Draft review (SRF-4)

Serves top tasks T3, T6. Preview: [draft-review.html](previews/draft-review.html).

### Content, in priority order

1. The agent's mark, name and one-line purpose.
2. What it does, when it runs with the first run, what it can do per app with what it cannot, each with Edit in place (PAT-3).
3. What the platform assumed, in plain words.
4. A sticky action bar: Save, and Save and run now, with "Nothing runs until you save".

### Primary action

Save and run now, so the first result arrives in the same sitting.

### States

- The draft, ready to check.
- An app needs connecting: Connect on that app's row; Save stays possible and Run now explains why it waits.
- A field needs fixing: the summary banner and the error under the field (ED-9).
- Leaving with unsaved changes: the leaving guard dialog (PAT-3).

### Data

Creation session draft, catalog actions per app, connection status.

### Narrow screens

Cards stack; the action bar stays at the foot with full-width buttons.

### Components

DS-6, DS-9, DS-11, DS-12, DS-22, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Agents (SRF-5)

Serves top tasks T1, T9. Preview: [agents-list.html](previews/agents-list.html).

### Content, in priority order

1. The title with how many agents are active and paused.
2. An agent card per agent (PAT-17): what it produces (its last result headline, CR-24), when it runs next, its apps, and its health only when something is wrong.

### Primary action

Run now on each healthy card; the fix on a failing card; Resume on a paused one.

### States

- Agents with results, one failing, one paused.
- Menu open on a card: Edit setup, Pause, Ask about its work, then Delete agent last and in the danger colour (DS-24).
- No agents yet: what an agent is and Create agent.
- Loading.

### Data

Agents with status, last result headline (CR-24) and next due time.

### Narrow screens

One card per row, full width.

### Components

DS-8, DS-9, DS-16, DS-18, DS-21, DS-22, DS-24, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Agent (SRF-6)

Serves top tasks T4, T5, T7, T9. Preview: [agent-detail.html](previews/agent-detail.html).

### Content, in priority order

1. The agent's mark, name and purpose, with Run now and its menu.
2. Tabs: Overview, Setup, Chat (DS-23).
3. Overview: the latest result, recent runs, and a facts column (when it runs and next, which apps and what it may do there, status).
4. Setup: each part read first as a sentence, edited in place one section at a time (what it does, when it runs, what it can do, what the result contains).

### Primary action

Run now.

### States

- Overview.
- Setup, read.
- Setup, editing the schedule: frequency, days, time, the restating sentence and the next three times (PAT-9, CR-14).
- Paused: a banner and Resume as the primary action.
- Delete confirmation naming what is lost (PAT-6).

### Data

Agent, versions, schedule, runs, connections.

### Narrow screens

The facts column moves under the latest result; tabs stay; the header button goes full width under the title.

### Components

DS-10, DS-11, DS-12, DS-14, DS-20, DS-21, DS-22, DS-23, DS-28, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Agent chat (SRF-7)

Serves top tasks T8. Preview: [agent-chat.html](previews/agent-chat.html).

### Content, in priority order

1. The agent header and tabs, with Chat selected.
2. One line on what chat can do: answer from what the agent already read, never act in apps.
3. The conversation, newest at the bottom, with the runs each answer drew on.

### Primary action

Send.

### States

- A conversation, including a decline that names the boundary and points to Setup (PAT-10).
- No conversation yet: two example questions.
- Message not sent: Not sent and Retry under the message.
- Writing: the typing indicator in the agent's bubble.

### Data

Chat thread and messages, replies streamed.

### Narrow screens

Bubbles take up to 85 % of the width; the composer sits above the bottom bar.

### Components

DS-6, DS-23, DS-27, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Runs (SRF-8)

Serves top tasks T2, T4. Preview: [runs-list.html](previews/runs-list.html).

### Content, in priority order

1. Status filters with counts (DS-28).
2. Runs grouped by day, newest first: status, the agent, what the run produced or why it stopped in a phrase, how it started and when.
3. Repeated skips folded into one row (FR-104).

### Primary action

Opening a run.

### States

- All runs.
- A filter with no runs: what that means and Show all runs.
- No runs yet: what a run is and Run an agent.
- Loading and an error banner with Try again (PAT-7).

### Data

Runs with filters, cursor paging.

### Narrow screens

Rows stack status above the agent and phrase; filters scroll sideways inside their own row only.

### Components

DS-8, DS-10, DS-16, DS-21, DS-28, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Run (SRF-9)

Serves top tasks T1, T2, T4. Preview: [run-detail.html](previews/run-detail.html).

### Content, in priority order

1. The agent as the title and when, how it started and how long it took as the meta line.
2. What matters first (PAT-5): the result when it completed, the failure panel when it failed, the live steps while it runs.
3. What the agent did: the steps in order as sentences with the app and links (CR-21); identifiers behind Details.
4. A facts column: the agent, the apps used, the next run, Ask about this run.

### Primary action

By outcome: Run again when completed; the cause's fix (for example Reconnect Chat) when failed; Cancel run while running.

### States

- Queued: a spinner and "Waiting to start…"; after a minute, a warning that the run service may be down and the run starts once it is back.
- Running before its first step: a spinner and "Starting the first step…".
- Completed.
- Running, with steps arriving live and a note that the person can leave.
- Cancelled, with Run again.
- Failed, naming the app at fault so the agent is not blamed.
- Partly completed: what worked, what did not, and the result that exists.
- Live updates interrupted, with Reconnect (PAT-15).

### Data

Run, events after a cursor with the live stream, result.

### Narrow screens

The facts column moves under the steps; the failure panel's actions go full width.

### Components

DS-8, DS-12, DS-15, DS-20, DS-22, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Apps (SRF-10)

Serves top tasks T6. Preview: [apps.html](previews/apps.html).

### Content, in priority order

1. A card per connected app: status, which agents use it, and what agents may and may not do there.
2. An app that needs reconnecting comes first with its fix.
3. Connect your own: the apps not yet connected, each with what agents could do.

### Primary action

Reconnect on an app that needs it; otherwise Connect on the first unconnected app.

### States

- Connected, needs reconnecting, not connected.
- Reconnected: a success banner naming the agents that work again, with Run it now.
- Disconnect confirmation naming the agents that stop working (PAT-6).

### Data

Catalog and connections.

### Narrow screens

Cards stack; the action moves under the app's text.

### Components

DS-8, DS-11, DS-12, DS-22, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Account (SRF-11)

Serves top tasks T10. Preview: [plan-and-account.html](previews/plan-and-account.html).

### Content, in priority order

1. The plan with each quota as numbers first and a meter, and when runs reset (DS-17).
2. Preferences: time zone with the current time, appearance.
3. Help and legal links, Sign out, and Delete account last.

### Primary action

None by default; at a limit, the limit's own next step.

### States

- Plan, usage and settings, with one quota at its limit.
- Delete account confirmation, typed to confirm (PAT-6).

### Data

Plan, usage, account.

### Narrow screens

One column; meters full width.

### Components

DS-11, DS-17, DS-26, DS-28, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Notifications (SRF-12)

Serves top tasks T2. Preview: [notifications.html](previews/notifications.html).

### Content, in priority order

1. A panel from the bell: failures first, then new results, each with when; new items marked until opened (PAT-14).

### Primary action

Opening an item.

### States

- Panel open with new items.
- Nothing new: what appears here.

### Data

Notifications (CR-16).

### Narrow screens

A full-width sheet from the top bar.

### Components

DS-10, DS-16, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Operator console (SRF-13)

Serves top tasks O1. Preview: [operator-console.html](previews/operator-console.html).

### Content, in priority order

1. Service health in four figures, each with its target or trend.
2. Find an account by metadata; the result row with Suspend.
3. A note that agent instructions, results and app content are never shown here.

### Primary action

Find.

### States

- Service view and account lookup.
- Suspend with a reason: the reason is required and the button says so (PAT-13).

### Data

Operator resources of the contract (IF-6).

### Narrow screens

Figures two per row; the table becomes stacked label and value rows.

### Components

DS-6, DS-10, DS-11, on the shell and foundations of DS-1 to DS-4 and DS-19.

## Privacy and terms (SRF-14)

Serves top tasks none. Preview: [privacy-and-terms.html](previews/privacy-and-terms.html).

### Content, in priority order

1. What is kept and for how long, what agents read, how to delete data, the terms of use, in plain sections.

### Primary action

None.

### States

- Readable without signing in.

### Data

None.

### Narrow screens

The same reading column with a 16 px gutter.

### Components

DS-1, DS-2, on the shell and foundations of DS-1 to DS-4 and DS-19.
