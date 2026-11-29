Recurring interactions, defined once. Screens in the [screens](screens/README.md) section name the pattern they use. "Announced" says what assistive technology is told.

## PAT-1 Clarification dialogue

Serves: UX-3, J-2.

Rule: one question at a time. Answers are a group of selectable options plus an option that opens a free-text field. Progress is written as text: question number out of the clarification limit (P-3). A Back control reopens the previous question with its answer; changing an earlier answer does not count as a new question (BR-16).

States: asking, answering, moving on, generating.

Keyboard: arrow keys move between options, Enter or Space selects, Tab reaches Back and Continue.

Announced: the new question and its progress when it appears; focus moves to the question heading.

Content: the question is a sentence; options are short phrases that can be chosen without reading the others.

## PAT-2 Progress with cancel

Serves: UX-4, J-2.

Rule: while generating, show named stages (understanding the description, building the configuration) and a Cancel control. Failure keeps what the user typed and offers Retry (FR-15).

States: working, failed, cancelled, done.

Keyboard: Cancel is reachable in the first Tab stop after the progress text.

Announced: stage changes politely, at most once per stage.

Content: no percentage unless the contract provides one (CR-13).

## PAT-3 Editable draft with a leaving guard

Serves: UX-5, J-3.

Rule: every field of the configuration is editable in place. Skills are a list with Add and Remove buttons, no dragging. Each required app shows its connection status with a Connect action. Saving with an empty required field marks the field with text and moves focus to the first one. Leaving with unsaved changes asks for confirmation in a dialog (PAT-6).

States: pristine, edited, invalid, saving, saved.

Keyboard: standard form order; Add and Remove are buttons with names that include the item.

Announced: the number of problems when a save fails, then focus on the first.

Content: field labels use glossary terms (objective, instructions, skill, output format, schedule).

## PAT-4 Status language

Serves: UX-6, J-9.

Rule: every status is an icon with text, never color alone. One vocabulary, defined in the [content](content.md) section, is used on every surface.

States: those of the agent, run, connection, schedule and account lifecycles.

Keyboard: statuses are not interactive.

Announced: the text of the status.

Content: the label is the lifecycle state in plain words.

## PAT-5 Live run view and failure panel

Serves: UX-7, J-5, J-9.

Rule: events appear in order as they happen, each with time, step and outcome. New events are added at the end and announced in batches. A control stops automatic scrolling. A failed run shows a panel with the reason label, the explanation and one primary action that matches the cause (reconnect, edit, run again). Release 2 browsing runs also list visited addresses (CAP-12, FR-78).

States: queued, running, completed, failed, cancelled, skipped, stream interrupted (PAT-15).

Keyboard: the event list is a readable region; the primary action is the first control after the panel text.

Announced: status changes and batches of new events politely; a failure as an alert once.

Content: failure text comes from the [content](content.md) section.

## PAT-6 Confirmation of destructive actions

Serves: UX-8, J-8.

Rule: a dialog names what will be lost, in the user's terms. The confirm button names the action and object. Default focus is on Cancel. Escape cancels. Focus returns to the control that opened the dialog.

States: open, confirmed, cancelled.

Keyboard: focus stays inside the dialog while it is open.

Announced: the dialog title and message when it opens.

Content: "Delete this agent and its run history" style labels; no "Are you sure".

## PAT-7 Loading, empty, error and partial states

Serves: UX-9, J-1.

Rule: every surface defines all four. Empty and error states offer a next action. Partial means one section failed while others loaded; only that section shows the error with a retry.

States: loading, empty, error, partial.

Keyboard: the next action is focusable and first in the state block.

Announced: loading as busy, error as an alert, empty as plain text.

Content: say what happened and what to do; no blame.

## PAT-8 Attention-first dashboard

Serves: UX-10, J-10.

Rule: order is items needing attention (failures, needs connection), counts, briefing, latest results, upcoming runs. Each item links to its agent or run (FR-67).

States: with attention items, without, no agents (empty state with the create action, FR-65).

Keyboard: sections in reading order with headings.

Announced: section headings; counts as text.

Content: counts are numbers with labels, never icons alone.

## PAT-9 Schedule picker

Serves: UX-11, J-6.

Rule: choose frequency (once, daily, weekly on chosen days, monthly on a day), then days, then time. A sentence restates the choice ("Every Monday and Wednesday at the chosen time, in your timezone") and the next three due times are listed in the user's timezone before saving (CR-14). Invalid combinations are blocked with text, such as a one-time date in the past (FR-34). The timezone is shown with a way to change it.

States: manual only, editing, invalid, saved.

Keyboard: native-style controls for date, time and days; no dragging.

Announced: the sentence and the due times when they change, politely.

Content: times use the user's timezone and clock convention.

## PAT-10 Chat conversation

Serves: UX-12, J-7.

Rule: a message list, a text field and a Send control. Sending, waiting for a reply and a failed send each show text; a failed send offers Retry. A declined write request states that chat only reads and offers a Run action (FR-59).

States: idle, sending, reply in progress, failed.

Keyboard: Enter sends, Shift plus Enter adds a line; the list is reachable by Tab.

Announced: new replies politely once complete, not word by word.

Content: first-person agent voice limited to facts the agent knows.

## PAT-11 Quota and refusal messages

Serves: UX-15, J-2, J-5.

Rule: a refusal names the quota or the failed condition, current use, when it resets where relevant, and the next step. Usage meters show numbers against each quota with text, not bars alone (FR-68, FR-69).

States: near limit, at limit.

Keyboard: the next step is a link or button directly after the message.

Announced: refusals as alerts.

Content: from the [content](content.md) section.

## PAT-12 Connection status and action

Serves: UX-17, J-4.

Rule: each app shows its status and one primary action: Connect, Reconnect or Disconnect. Returning from authorization shows a banner with the result (FR-27).

States: connected, expired, revoked, not connected.

Keyboard: one control per app is the primary action.

Announced: the banner politely.

Content: the app name is part of every button label.

## PAT-13 Operator action with a reason

Serves: UX-16, J-11.

Rule: suspend, reinstate and disabling an app require a typed reason before the confirm control is enabled. The console is visibly separate and never shows result or chat content (BR-28). After the action, the audit record is shown.

States: empty reason, ready, confirmed.

Keyboard: the confirm control stays disabled until the reason has text, and says why.

Announced: the reason requirement as helper text.

Content: operator wording stays factual.

## PAT-14 Notifications

Serves: UX-9, J-9.

Rule: the header shows the number of unviewed items as text. The panel lists items until the related run is viewed (FR-66). Opening an item marks it viewed. New items do not interrupt the user.

States: none, unviewed, all viewed.

Keyboard: the panel opens with one control and closes with Escape.

Announced: new items politely, not as alerts.

Content: each item says what happened and which agent.

## PAT-15 Connection loss and session expiry

Serves: UX-9, J-5.

Rule: if live updates are interrupted, a banner says so and updates reconnect on their own, resuming from the last event. If a session expires during an edit, the form state is kept locally, sign-in returns to the same place and the edit is restored (D-30, CR-12).

States: reconnecting, reconnected, session expired.

Keyboard: the banner is not a focus trap.

Announced: reconnecting politely, session expiry as an alert.

Content: say what is happening and that nothing was lost.

Reviewed against: 7c46060
