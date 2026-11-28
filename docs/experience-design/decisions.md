Experience decisions in the MADR minimal form: context, options, outcome, consequences. All are proposed.

## ED-1 Persistent primary navigation with an always-available Create action

Status: proposed. Serves: UX-10, UX-16, UX-18, NFR-13.

Context: Five destinations for users and one separate console for operators; first-time users must find their way unaided.

Options: (1) top tabs; (2) side navigation; (3) a command bar only.

Outcome: option 1 or 2 as one persistent primary navigation, with Create agent always visible. At narrow widths it becomes a menu button. The operator console has its own navigation and address.

Consequences: Good: few places to look, predictable. Bad: the menu button hides destinations on narrow screens.

## ED-2 Attention-first dashboard

Status: proposed. Serves: UX-10, J-10, OBJ-3.

Context: The dashboard must show what needs the user before what happened.

Options: (1) a chronological feed; (2) metrics first; (3) items needing attention first.

Outcome: option 3, as in PAT-8.

Consequences: Good: failures are never buried. Bad: a user with nothing wrong sees a shorter first section, so counts and results follow directly.

## ED-3 Creation as a dedicated, focused surface

Status: proposed. Serves: UX-2, UX-3, UX-4, NFR-13.

Context: Creation mixes typing, one question at a time, waiting and a draft.

Options: (1) a modal flow; (2) a chat-style thread; (3) a dedicated surface with one question at a time.

Outcome: option 3.

Consequences: Good: simple focus management, Back works, the question counter is clear. Bad: leaving the surface mid-way needs the saved session to resume.

## ED-4 Draft review as an in-place form

Status: proposed. Serves: UX-5, J-3, NFR-12.

Context: The draft has many fields, skills and a schedule.

Options: (1) a separate edit mode; (2) edits by conversation; (3) an in-place form with sections.

Outcome: option 3 with a leaving guard.

Consequences: Good: every field visible and keyboard-reachable. Bad: a long form on narrow screens, mitigated by stacked sections.

## ED-5 Run events as a timeline with batched, polite announcements

Status: proposed. Serves: UX-7, NFR-12, FR-43.

Context: A run can emit many events quickly.

Options: (1) a raw log; (2) an announcement for every event; (3) an ordered timeline with batched polite announcements and a way to stop scrolling.

Outcome: option 3.

Consequences: Good: usable with a screen reader. Bad: announcements lag slightly behind events.

## ED-6 Confirmation only for destructive actions

Status: proposed. Serves: UX-8, J-8.

Context: Deleting an agent, disconnecting an app and deleting an account lose data or access.

Options: (1) confirm every change; (2) undo after every change; (3) confirm destructive actions only.

Outcome: option 3. Other changes are corrected by editing.

Consequences: Good: no confirmation fatigue. Bad: a user who regrets a non-destructive change must reverse it by hand.

## ED-7 Structured schedule input

Status: proposed. Serves: UX-11, J-6, A-1.

Context: Users are not technical; wrong schedules fail silently.

Options: (1) free-text natural language; (2) an expression syntax; (3) structured controls with a restating sentence and the next due times.

Outcome: option 3, which needs the contract to compute due times without saving (CR-14).

Consequences: Good: errors are prevented and visible. Bad: less flexible than free text.

## ED-8 One status vocabulary

Status: proposed. Serves: UX-6, J-9.

Context: Statuses appear on many surfaces.

Options: (1) wording per surface; (2) one vocabulary in the [content](content.md) section.

Outcome: option 2.

Consequences: Good: consistent, searchable. Bad: a state change in the definition must be mirrored here.

## ED-9 Errors next to their cause, with a summary

Status: proposed. Serves: UX-9, NFR-12, FR-5.

Context: Errors must be found, understood and fixed.

Options: (1) temporary notices only; (2) inline only; (3) inline plus a summary at the top of forms, and a panel for run failures.

Outcome: option 3.

Consequences: Good: errors identified in text and by position. Bad: more elements to keep consistent.

## ED-10 One adaptive layout for narrow screens

Status: proposed. Serves: UX-18, A-16, NFR-11.

Context: Screens must work from a narrow width.

Options: (1) tables that scroll sideways; (2) separate narrow views; (3) one layout that adapts, with tables becoming cards.

Outcome: option 3.

Consequences: Good: one specification, no horizontal scrolling. Bad: dense tables lose side-by-side comparison on narrow screens.

## ED-11 Sessions that expire keep unsaved edits

Status: proposed. Serves: D-30, FR-15, NFR-12, CR-12.

Context: Server-side sessions expire; edits may be in progress.

Options: (1) discard the edit; (2) ask what to do; (3) keep the edit locally and restore it after sign-in.

Outcome: option 3. It depends on what the client approach allows (CR-12).

Consequences: Good: no lost work, meets redundant entry. Bad: locally kept edits must be cleared on sign-out.

## ED-12 Notifications as a panel, not interrupting messages

Status: proposed. Serves: FR-66, A-11, NFR-12.

Context: Notifications are in-product only (A-11) and must not interrupt.

Options: (1) transient messages; (2) a panel with an unviewed count; (3) email only.

Outcome: option 2.

Consequences: Good: nothing interrupts; items persist until viewed. Bad: a user who never opens the panel may miss an item, which the dashboard's attention section covers.

## Gate

Run 2026-11-13. A result without evidence reads "needs a read".

| Gate                                                                          | Result                                        | Evidence                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 References across folders                                                  | Pass                                          | Automated: 0 errors, including no redefinition of earlier IDs                                                                                                                                                                                                                 |
| G2 Journeys, interaction requirements and capabilities addressed              | Pass                                          | Automated coverage: all 11 journeys, 18 interaction requirements and 12 capabilities are cited                                                                                                                                                                                |
| G3 Every item traces to the definition                                        | Pass                                          | Automated: every surface, pattern, design-system element, decision and change request cites a definition item                                                                                                                                                                 |
| G4 Every failure exit has a state and a message                               | Pass, author-checked                          | The definition has 9 failure exits; each maps to a branch in the [flows](flows.md) section and a message in the [content](content.md) section                                                                                                                                 |
| G5 Every cause shown has a message with a next action                         | Pass, author-checked                          | Five failure reason codes plus the unknown-outcome case, six skip causes, refusals, quota, sign-in, creation, connection, chat and system messages in the [content](content.md) section. Causes other than failure have no stable codes (CR-15)                               |
| G6 Four states per surface                                                    | Pass for structure, needs a read for content  | All 13 screens carry a States line (counted)                                                                                                                                                                                                                                  |
| G7 Patterns state keyboard, name, role and announcements; new criteria mapped | Needs a read                                  | Table of 15 patterns and a table of the new criteria by name; the underlying guidance is only partly verified                                                                                                                                                                 |
| G8 Narrow-screen layout per screen                                            | Pass for structure, needs a read for content  | All 13 screens carry a Narrow line (counted)                                                                                                                                                                                                                                  |
| G9 Glossary terms                                                             | Pass for the automated part                   | Avoided-term scan: 0 warnings. Undefined terms need a read                                                                                                                                                                                                                    |
| G10 Interface needs met or filed                                              | Needs a read                                  | Every screen lists its data needs. Unmet needs are filed: CR-13, CR-14, CR-15, CR-16, CR-18                                                                                                                                                                                   |
| G11 Usability plan verifies the targets                                       | Needs a read                                  | Plan covers NFR-13 and NFR-12. It cannot run until an interface exists                                                                                                                                                                                                        |
| G12 No technology, brand or visual decision                                   | Needs a read                                  | Client approach filed as CR-12, brand brief as CR-17                                                                                                                                                                                                                          |
| G13 Consistency analysis                                                      | Done by the author, needs an independent read | Journeys to screens by automated coverage and by hand; statuses compared with the definition's lifecycles; contract needs compared with the design's interface; scenario probes covered by PAT-15, ED-5, ED-11 and CR-16; heuristic checklist written but not run as a review |
| G14 No filler, no raw dumps                                                   | Needs a read                                  | Cannot be judged by the author                                                                                                                                                                                                                                                |

### Needs outside this stage

- CR-12: answered in the design by AD-16 and AD-17 (Next.js full-stack). The experience notes assume a client that reconnects live updates and restores unsaved edits; that needs confirming when building.
- CR-13, CR-14: interface additions for generation progress and cancel, and for computing due times without saving.
- CR-15, CR-16, CR-18, CR-19: stable causes for skips and refusals, unread rules, display size limits, help.
- CR-17: a brand brief.

### Limits

- Nothing was visually checked, and no interface exists, so nothing was user-tested.
- The accessibility guidance is partly verified from secondary sources. Recheck against the official guides when building.
- Example text in screens is working copy, not final wording.
