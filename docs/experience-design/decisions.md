Experience decisions: context, options with criteria, outcome, consequences. The owner pre-approved the recommended outcome of each; all are accepted.

## ED-1 A sidebar on wide screens

Status: accepted. Serves: UX-10, UX-18, NFR-13.

Context: four destinations, an always-reachable Create agent, notifications and a usage line, on screens from 360 to 1440 px and wider.

Options: (1) a top bar of links, as built; (2) a sidebar; (3) a command bar only. Criteria: the destinations stay visible, the wide screen is used, nothing wraps.

Outcome: option 2 from 1024 px, narrowing to icons from 640 px; the account menu and the usage line sit at its foot.

Consequences: Good: room for a usage line and the bell; the main column keeps its width for results. Bad: 232 px of the screen is navigation.

## ED-2 Results-first home

Status: accepted. Serves: UX-10, J-10, OBJ-3, OBJ-4.

Context: the built home leads with counts and lists results by date (audit A1). UX-10 orders the home: attention, counts, briefing, latest results, upcoming runs.

Options: (1) counts first; (2) attention first, then results read in place; (3) a chronological feed. Criteria: the moment of value at a glance, failures never buried.

Outcome: option 2. Needs you first; the counts become one line inside the briefing sentence ("3 completed, 1 failed in the last 7 days"); latest results show their first section (CR-20); Coming up last. The order of UX-10 is kept, with counts folded into the briefing line.

Consequences: Good: the person reads results without a click. Bad: depends on CR-20; without it a result card shows its agent, time and a link only.

## ED-3 Creation as a dedicated, focused surface

Status: superseded by ED-18. Serves: UX-2, UX-3, UX-4, NFR-13.

Context: creation mixes typing, one question at a time, waiting and a draft.

Options: (1) a modal; (2) a chat thread; (3) a dedicated page, one step at a time. Criteria: focus, Back works, the question counter is clear.

Outcome: option 3, without the sidebar, with a close control back to where the person came from.

Consequences: Good: one thing on the screen at a time. Bad: leaving mid-way relies on the kept session (P-4).

## ED-4 Draft review as a readable document, edited in place

Status: accepted. Serves: UX-5, J-3, NFR-12.

Context: the draft has nine parts; the built review is a form of inputs.

Options: (1) a form; (2) a document of sentences where each part has an Edit control that turns it into its input; (3) edits by conversation. Criteria: the person reads the chore back first; every field stays editable (UX-5).

Outcome: option 2. Each part reads as text; Edit opens it in place; required apps sit at the top with their connect action; Save agent is the one primary action.

Consequences: Good: reads like the chore; the assumptions are visible. Bad: one more click per edit than an open form.

## ED-5 Run steps as sentences, announced in batches

Status: accepted. Serves: UX-7, NFR-12, FR-43.

Context: events are identifiers (audit A7) and a run can emit many quickly.

Options: (1) a raw log; (2) numbered sentences from the catalog with detail (CR-21) and links, identifiers behind Details; (3) an announcement per event. Criteria: readable, checkable, not noisy for a screen reader.

Outcome: option 2, with new steps announced politely in batches and a control that stops following new steps.

Consequences: Good: the steps read as what the agent did. Bad: the detail line depends on CR-21.

## ED-6 Confirmation only for destructive actions

Status: accepted. Serves: UX-8.

Context: pausing and running are reversible; deleting and disconnecting are not.

Options: (1) confirm everything; (2) confirm only deletion, disconnecting and account deletion; (3) undo instead of confirm. Criteria: no surprise loss, no needless dialogs.

Outcome: option 2, each dialog naming the consequence.

Consequences: Good: few dialogs. Bad: a mistaken pause is undone by Resume, not prevented.

## ED-7 A structured schedule with a restating sentence

Status: accepted. Serves: UX-11, FR-33.

Context: people say "every weekday at 8"; the platform needs a rule.

Options: (1) free text; (2) frequency, days and time controls with a sentence and the next three times; (3) a calendar. Criteria: no syntax, the result is checkable before saving.

Outcome: option 2 (PAT-9); the next three times need CR-14.

Consequences: Good: errors are prevented. Bad: rules outside daily, weekly, monthly and once are not expressible, which BR-27 also limits.

## ED-8 One status vocabulary

Status: accepted. Serves: UX-6.

Context: agents, runs, connections and drafts each have states.

Options: (1) per-surface wording; (2) one vocabulary with icon and text everywhere. Criteria: consistency, never colour alone.

Outcome: option 2, in the [content](content.md) section.

Consequences: Good: learn once. Bad: some labels are longer than a single word.

## ED-9 Errors next to their cause, with a summary

Status: accepted. Serves: UX-9, NFR-12.

Context: a refused save or a failed request must say what to do.

Options: (1) a toast; (2) inline at the field with a summary at the top of a long form; (3) a dialog. Criteria: the person finds and fixes the cause.

Outcome: option 2; toasts only for confirmations of something done.

Consequences: Good: the cause and fix sit together. Bad: none known.

## ED-10 One adaptive layout

Status: accepted. Serves: UX-18, A-16.

Context: the product must work from 360 px.

Options: (1) separate phone screens; (2) one layout whose second column stacks below the first, and whose tables become stacked rows. Criteria: one design to build and test.

Outcome: option 2, mobile first.

Consequences: Good: one design. Bad: the run table result becomes a list of rows on phones.

## ED-11 Expired sessions keep unsaved edits

Status: accepted. Serves: FR-94, NFR-13.

Context: sessions end after P-19 or P-20; a person may be mid-edit.

Options: (1) lose the edit; (2) keep the edit in the browser and restore it after signing in again. Criteria: no lost work.

Outcome: option 2 (PAT-15).

Consequences: Good: nothing lost. Bad: the client stores a draft locally until it is saved or discarded.

## ED-12 Notifications as a panel from the bell

Status: accepted. Serves: FR-66, UX-9.

Context: failed runs and lost connections stay until viewed.

Options: (1) a page; (2) a panel from a bell with a badge count, full screen on phones; (3) toasts. Criteria: reachable from every page, never interrupting.

Outcome: option 2 (PAT-14); the home's Needs you holds the same items.

Consequences: Good: one place, never in the way. Bad: the panel and the home show the same items twice, by design.

## ED-13 A bottom bar on phones with Create in the middle

Status: accepted. Serves: UX-18, NFR-13.

Context: on phones the built links wrap to two lines (audit A4).

Options: (1) a menu button; (2) a bottom bar with Home, Agents, Create, Runs and Apps; (3) a top bar of icons. Criteria: destinations visible, thumb reach, Create always one tap.

Outcome: option 2; the bell and the account button sit in a top bar.

Consequences: Good: nothing hidden. Bad: 64 px of the phone screen is navigation.

## ED-14 Merged concept: results feed, coming-up rail, agent cards

Status: accepted. Serves: UX-10, J-10, J-5, OBJ-3.

Context: three concepts were rendered and critiqued in [concepts](structure.md#concepts).

Options: (A) results feed; (B) agent board; (C) day timeline. Criteria: moment of value at a glance, the four principles, the ranked top tasks.

Outcome: A's home (briefing, Needs you, latest results read in place) with C's Coming up as a second column, B's card as the Agents list, and the run page result-first with C's numbered steps.

Consequences: Good: T1, T2 and T5 on the home. Bad: the home has two columns to hold at 1024 px; below that it stacks.

## ED-15 Visual direction: calm and precise

Status: accepted. Serves: CR-17, UX-6, NFR-12.

Context: there is no brand brief (CR-17). Three style tiles in [style tiles](previews/style-tiles.html) set type, colour, space and components around one real result and one failure.

Options: (A) calm and precise: cool neutrals, hairlines, one cobalt accent, Geist; (B) warm and plain: stone neutrals, forest green, IBM Plex Sans; (C) dense and technical: near-black, lime accent, Inter Tight at 13 px. Criteria: the occasional non-technical visitor (A-1), the principles Quiet until needed and Results first, an accent distinct from every status colour, contrast in both modes.

Outcome: A, written as the theme note in the [design system](design-system.md), starting from the hairline theme with less density and a larger body size.

Consequences: Good: results read first, failures are the only loud thing, the primary action never reads as success. Bad: a quiet look stands out less among the category's loud brands; the wordmark and the agent marks carry the identity until a brand brief exists.

## ED-16 The design system is the interface kit, themed

Status: accepted. Serves: NFR-12.

Context: system design's technology names shadcn/ui as the interface kit; the theme note named its own tokens and drew every component by hand.

Options: (A) the kit's theme variables carry the product's values and each component maps to a kit component, block or custom composite; (B) the product's own token names, translated to the kit at build.

Outcome: A, in the [components table](design-system.md#components): 16 components stock, 5 with an added variant, and 4 composed from kit parts where the kit has nothing that fits (creation stages, the schedule control, the bottom bar, the needs-you item); type, space and colour are the kit's theme.

Consequences: Good: build installs instead of re-creating, and the theme reaches every kit component unchanged. Bad: some names are the kit's (`--accent` is the soft selection ground, `--link` the cobalt text).

## ED-17 Content on the page, frames for objects

Status: accepted. Serves: NFR-12.

Context: the taste pass (C9 to C17) found every section framed on a grey page, a title that barely led the body and status far from its subject.

Options: (A) a white page where only objects carry a hairline frame, a 24 px page title and the status beside it; (B) the grey page with lighter panels.

Outcome: A, in the [design system](design-system.md) and the previews; the visual direction of ED-15 is unchanged.

Consequences: Good: content leads, frames mean "this is a thing you can act on", the first glance lands on the title and its state. Bad: on a white page the hairlines carry all the grouping, so spacing between groups has to stay generous.

## ED-18 Creation as its own page inside the app shell

Status: accepted. Serves: UX-2, UX-3, UX-4, NFR-13. Supersedes ED-3.

Context: creation without the sidebar, behind a close control, read as a different product, and the journey from the agents list had no visible way back.

Options: (1) keep the focused surface without the shell; (2) its own page inside the shell, one narrow column, a back link to Agents.

Outcome: option 2.

Consequences: Good: the navigation, the way back and the layout carry over from every other screen. Bad: the sidebar stays in view while the person types, so the column keeps the focus by its width alone.

## ED-19 State changes are paced, held in place and reported by toasts

Status: accepted. Serves: UX-6, UX-7, UX-9, NFR-12.

Context: on the run page the Cancel and Run again buttons swapped instantly, Run again could be clicked repeatedly, the failure panel pushed the content down when it arrived, and short states flashed.

Options: (A) page states held in one section that keeps its place, action results as toasts, and one shared pending button; (B) fix each screen on its own.

Outcome: A, in the [design system](design-system.md#state-changes): the run page has one Outcome section from the first render, action buttons show a spinner and stay disabled while their request runs, and the result of an action is a toast.

Consequences: Good: every action behaves the same and nothing moves when a state arrives. Bad: a spinner shows only for requests over 150 ms and then stays 500 ms, so a fast request can feel slightly slower than it is.
