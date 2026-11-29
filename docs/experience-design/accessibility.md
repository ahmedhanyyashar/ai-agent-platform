How the product meets WCAG 2.2 AA (NFR-12) and works on narrow screens (UX-18, A-16). Every interaction works by keyboard, has visible focus, labelled inputs and announced live changes (UX-13).

## Patterns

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

## New criteria of WCAG 2.2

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

## Contrast

Every text pair of the [design system](design-system.md) colour table meets 4.5:1 and every input outline, focus ring and filled button meets 3:1 against the surface, in light and dark: 58 pairs, computed from the table with the WCAG relative-luminance formula.

## Other checks at AA

From memory of the criteria names; each is checked in the audit.

- Text and interface contrast (DS-3), reflow without horizontal scrolling at the narrow width, text resizing, text spacing, labels and instructions on every input, error identification and suggestion, page titles, headings, language of the page, focus order, status messages exposed to assistive technology.

## Live regions

- Live regions exist when the page loads, before their content changes.
- Routine updates (run events, replies, notifications, reconnecting) use a polite region and are batched; the batch interval is configuration.
- Failures, refusals and session expiry use an alert, once.
- Only dialogs trap focus.

## Keyboard-only paths

The paths used in the accessibility test (the [usability plan](usability-plan.md) section).

| Journey         | Ref | Path                                                                                      |
| --------------- | --- | ----------------------------------------------------------------------------------------- |
| Sign-in         | J-1 | Provider button, then the dashboard heading receives focus                                |
| Create an agent | J-2 | Prompt field, Continue, question options, Continue until the draft heading receives focus |
| Review and save | J-3 | Fields in order, Connect buttons, Save; on failure focus goes to the first problem        |
| Connect an app  | J-4 | Connect button, return to the origin with the banner announced                            |
| Run and read    | J-5 | Run now, run detail heading receives focus, events readable, primary action reachable     |
| Schedule        | J-6 | Schedule controls in order, sentence and due times announced, Save                        |

## Narrow screens

- One column on every surface. Primary navigation becomes a menu button (ED-1, ED-10).
- Tables and lists become stacked cards with label and value on separate lines.
- Dialogs use the full width. Action bars stay in the page flow, not fixed, unless they never cover focus.
- No primary task needs horizontal scrolling; long result sections and event rows wrap (CR-18).
- Each screen in the [screens](screens/README.md) section states its narrow layout.

Reviewed against: 7c46060
