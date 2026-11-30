Recurring interactions, defined once. Screens in the [screens](screens.md) section name the pattern they use. "Announced" says what assistive technology is told.

## PAT-1 Clarification dialogue

Serves: UX-3, J-2.

Rule: one question at a time. Answers are a group of selectable options plus an option that opens a free-text field. Progress is written as text: question number out of the clarification limit (P-3). A Back control reopens the previous question with its answer; changing an earlier answer does not count as a new question (BR-16).

States: asking, answering, moving on, generating.

Keyboard: arrow keys move between options, Enter or Space selects, Tab reaches Back and Next question.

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

## PAT-5 Run story: result first, steps as sentences

Serves: UX-7, J-5, J-9.

Rule: a run page opens on what matters: the result (DS-20) when the run completed, the failure panel when it failed, the live step list (DS-15) while it runs. Steps are numbered sentences in the person's words with the app and a link to the item touched ("Read 14 new messages in Mail", "Posted a summary to #team in Chat", CR-21); identifiers, action names and versions sit behind Details. A run that did part of its work says so per step ("Posted to #team; could not read Docs") rather than a single failure. A failure caused by an app says so and names the app ("Chat stopped accepting the agent's access at 06:00"), so the agent is not blamed for an outage it does not control; the panel carries one primary action that matches the cause (Reconnect Chat, Edit the agent, Run again). New steps are added at the end and announced in batches; a control stops automatic scrolling. Release 2 browsing runs also list visited addresses (CAP-12, FR-78).

States: queued, running, completed, partly completed, failed, cancelled, skipped, stream interrupted (PAT-15).

Keyboard: the result or failure panel comes first in reading order; the primary action is the first control after the panel text; Details is a disclosure button.

Announced: status changes and batches of new steps politely; a failure as an alert once.

Content: step sentences and failure text come from the [content](content.md) section; never "Request failed" alone.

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

## PAT-8 Results home

Serves: UX-10, J-10, J-5.

Rule: the home answers the moment of value in order (ED-14). A one-sentence briefing under the title ("Two agents ran overnight; one needs you."). Then Needs you: one DS-25 item per failed run, lost connection or near limit, each naming the agent and the cause with its app and carrying its one fix; when empty it is one "All clear" line, never a blank. Then Latest results: a result card (PAT-16) per recent run, newest first, the useful part readable in place. Coming up: the next runs as a short timeline, a side column from 1024 px and after the results below it. Counts appear only inside the briefing sentence, never as a block of numbers.

States: needs you and results; all clear and results; first visit with no agents (the creation prompt with four templates, FR-65); agents but no runs yet (each agent's next run and a Run now); loading (skeletons in the final shape); one section failed (that section's error with retry, the rest shown).

Keyboard: sections in reading order with headings; each fix button and each result card link is reachable in order.

Announced: section headings; the briefing sentence as the first text after the title; a fix's outcome as a polite status.

Content: the briefing and every item use the person's words and the app names; times as people say them.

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

## PAT-16 Result card

Serves: UX-10, FR-55, FR-64, J-10.

Rule: a card per completed run shows what the agent produced, not that it ran: the agent's mark and name, when ("Today at 08:00"), the first result section cut to its size limit (CR-20, CR-18), and one line of what the agent did ("Read 14 messages in Mail"). The card title links to the run; Open run is its visible action. A run that did part of its work shows the partial badge and says what is missing.

States: completed, partly completed, loading (skeleton), result too long (cut with "Show all").

Keyboard: the title link, then Open run.

Announced: the card's heading names the agent and when.

Content: the result text exactly as produced (A-6); no counts of steps.

## PAT-17 Agent card

Serves: UX-10, FR-19, FR-40, J-6, J-8.

Rule: a card per agent says what it produces and whether it is healthy: its mark and name, the last result's headline (CR-24), when it runs next as a sentence ("Every weekday at 08:00, next tomorrow"), the apps it uses as marks, and its health only when something is wrong (a needs-you edge as DS-25). Run now is its visible action; Pause, Edit and Delete sit in its menu (DS-24), so nothing on the card can stop or remove the agent by a slip.

States: active, paused (muted with "Paused", Resume as the action), failing (danger edge with the fix), never run (the next run and Run now), loading.

Keyboard: the name link, Run now, then the menu.

Announced: the card's heading and its state word.

Content: no instructions or configuration text on the card.

## Accessibility

How the product meets WCAG 2.2 AA (NFR-12) and works on narrow screens (UX-18, A-16). Every interaction works by keyboard, has visible focus, labelled inputs and announced live changes (UX-13).

### Patterns

| Pattern                        | Ref    | Keyboard                                                    | Name, role and state                              | Announced                                  |
| ------------------------------ | ------ | ----------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------ |
| Clarification dialogue         | PAT-1  | Arrows within options, Enter or Space to select             | Options are a group with one question as its name | New question and progress                  |
| Progress with cancel           | PAT-2  | Cancel is the first stop after the text                     | Progress text is a status                         | Stage changes, politely                    |
| Editable draft                 | PAT-3  | Form order; Add and Remove are buttons                      | Each remove button names its item                 | Count of problems, then focus on the first |
| Status language                | PAT-4  | Not interactive                                             | Text always present with the icon                 | The text                                   |
| Run story                      | PAT-5  | Result or failure first; Details is a disclosure button     | Steps are a numbered, labelled list               | Batches politely; failure as an alert once |
| Destructive confirmation       | PAT-6  | Focus kept inside; Escape cancels                           | Dialog named by its title                         | Title and message on open                  |
| Loading, empty, error, partial | PAT-7  | Next action first in the block                              | Busy state on the loading region                  | Error as an alert                          |
| Results home                   | PAT-8  | Reading order with headings; each fix in order              | Sections have headings; briefing is plain text    | Section names                              |
| Schedule picker                | PAT-9  | Native-style controls; no dragging                          | Sentence summary tied to the controls             | Summary and due times, politely            |
| Chat                           | PAT-10 | Enter sends; Shift plus Enter adds a line                   | Message list is a log                             | Completed replies politely                 |
| Quota and refusals             | PAT-11 | Next step directly after the message                        | Message is an alert                               | The message                                |
| Connection status              | PAT-12 | One primary control per app                                 | Control name includes the app                     | Banner politely                            |
| Operator action                | PAT-13 | Confirm stays disabled until a reason is typed, and says so | Helper text linked to the field                   | Requirement as helper text                 |
| Notifications                  | PAT-14 | Open with one control, close with Escape                    | Count as text in the control's name               | New items politely                         |
| Result card                    | PAT-16 | Title link, then Open run                                   | Heading names the agent and when                  | Nothing extra                              |
| Agent card                     | PAT-17 | Name link, Run now, then the menu                           | Menu button names the agent                       | State word with the heading                |
| Connection loss and expiry     | PAT-15 | Banner never traps focus                                    | Banner is a status; expiry is an alert            | As stated                                  |

### New criteria of WCAG 2.2

Mapped by name, because the sources disagree on the split by level.

| Criterion                 | How it is met                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Focus not obscured        | The sticky header, the bottom field of chat and the notifications panel never cover the focused control; scrolling keeps a margin                  |
| Target size, minimum      | Every control meets the minimum target and has spacing around it, including on narrow screens (DS-5)                                               |
| Dragging movements        | Nothing requires dragging; reordering is done with buttons                                                                                         |
| Consistent help           | If any help exists it sits in the same place on every surface (CR-19)                                                                              |
| Redundant entry           | The prompt and answers are kept after a failure (FR-15); an expired session restores the edit (PAT-15); the draft is kept until saved or discarded |
| Accessible authentication | Sign-in happens at the identity provider; the platform adds no puzzle or memory test and allows pasting                                            |
| Focus appearance          | The focus indicator is stronger than the baseline requirement (DS-4)                                                                               |

### Contrast

Every text pair of the [design system](design-system.md) colour table meets 4.5:1 and every input outline, focus ring and filled button meets 3:1 against the surface, in light and dark: 58 pairs, computed from the table with the WCAG relative-luminance formula.

### Other checks at AA

From memory of the criteria names; each is checked in the audit.

- Text and interface contrast (DS-3), reflow without horizontal scrolling at the narrow width, text resizing, text spacing, labels and instructions on every input, error identification and suggestion, page titles, headings, language of the page, focus order, status messages exposed to assistive technology.

### Live regions

- Live regions exist when the page loads, before their content changes.
- Routine updates (run events, replies, notifications, reconnecting) use a polite region and are batched; the batch interval is configuration.
- Failures, refusals and session expiry use an alert, once.
- Only dialogs trap focus.

### Keyboard-only paths

The paths used in the accessibility test (the [usability plan](evaluation.md#usability) section).

| Journey         | Ref | Path                                                                                               |
| --------------- | --- | -------------------------------------------------------------------------------------------------- |
| Sign-in         | J-1 | Provider button, then the dashboard heading receives focus                                         |
| Create an agent | J-2 | Prompt field, Create draft, question options, Next question until the draft heading receives focus |
| Review and save | J-3 | Fields in order, Connect buttons, Save; on failure focus goes to the first problem                 |
| Connect an app  | J-4 | Connect button, return to the origin with the banner announced                                     |
| Run and read    | J-5 | Run now, run detail heading receives focus, events readable, primary action reachable              |
| Schedule        | J-6 | Schedule controls in order, sentence and due times announced, Save                                 |

### Narrow screens

- One column on every surface. Primary navigation becomes a menu button (ED-1, ED-10).
- Tables and lists become stacked cards with label and value on separate lines.
- Dialogs use the full width. Action bars stay in the page flow, not fixed, unless they never cover focus.
- No primary task needs horizontal scrolling; long result sections and event rows wrap (CR-18).
- Each screen in the [screens](screens.md) section states its narrow layout.
