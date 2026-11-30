## Critique

The design-lead critique of the previews: each round reviewed the rendered previews at 1440 and 390 px in light and dark, beside the category references in [research](research.md#competitive-study), against the [principles](research.md#principles), the top tasks in [inputs](research.md#inputs), the ten usability heuristics and the stage's craft bar.

### Round 1: home, run, agents

| Finding                                                                                       | Against           | Change                                                                                                                  |
| --------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| The run page's title was a time, so the person read the breadcrumb to know which agent it was | C1, Results first | The agent's name is the title; when, how it started and how long it took form the meta line; the back link goes to Runs |
| "Open in Mail" repeated as text after every result line made the result noisy                 | C3, Show the work | A quiet open-in-app icon link with its name as title and accessible name                                                |
| App marks on agent cards rendered as bare 12 px icons without their tile                      | C6                | The tile style applies wherever an app mark appears                                                                     |
| The Agents page carried a second filled Create agent beside the sidebar's                     | C2                | The header button is removed; Create agent stays in the shell and in the empty state                                    |

### Round 2: shell, agent page, creation

| Finding                                                                                                                                                   | Against                   | Change                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The shell's filled Create agent competed with each page's own primary action (Run now, Reconnect Chat), so screens had two filled buttons                 | C2, Quiet until needed    | The shell's Create agent is a secondary button and the phone bar's Create an accent-soft tile (DS-19); the page's primary is the only filled button on screen |
| Draft review put Save and run now below the fold, though it is the step that delivers the first result in the same sitting (moment of value, first visit) | C1, Describe, then refine | A sticky action bar at the foot of the flow with "Nothing runs until you save"                                                                                |
| The running run's meta line said "running" twice                                                                                                          | C4                        | "Running for 18 seconds · started by you"                                                                                                                     |

### Round 3: lists and remaining surfaces

| Finding                                                                                             | Against                | Change                                                                  |
| --------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| Status badges of different widths left agent names ragged in run lists, slowing a scan for failures | C3, Quiet until needed | A fixed status column in run lists on wide screens; rows wrap on phones |

### Round 4: taste (C9 to C17)

A detail pass over every preview by script (spacing, colour, type sizes, radii, quotes, motion) and by eye on the home, the run page and the agents list in light, dark and at phone width.

| Finding                                                                            | Against             | Change                                                                                                                                                 |
| ---------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Every section sat in a white panel on a grey page, so frames competed with content | C12, chrome recedes | The page is white; only objects (a result, an agent, a needs-you item) keep a hairline frame; the step list sits on the page between hairlines (ED-17) |
| The page title at 20 px barely led the 14 px body                                  | C3, C10             | Page titles at 24 px with balanced wrapping; group headings at 14 px semibold in the text colour instead of 12 px muted                                |
| The run's status sat at the far right, away from what it describes                 | C10 proximity       | The status badge sits beside the title                                                                                                                 |
| Each step showed a number and an outcome icon for the same job                     | C12                 | The icon marks each step; the list stays ordered for assistive technology                                                                              |
| A "Result" label inside the result frame repeated the page's own heading rhythm    | C10                 | "Result" is a section heading above the frame, like "What the agent did"                                                                               |
| Agent marks and app tiles carried their own borders inside framed cards            | C12                 | Marks and tiles sit on a muted ground without a border                                                                                                 |
| 24 straight quotes and apostrophes in visible text                                 | C11                 | Typographic quotes throughout                                                                                                                          |
| The bell count and the Sample tag used 10 and 11 px, off the type scale            | C11                 | Both at 12 px                                                                                                                                          |
| Step times did not align as figures                                                | C11                 | Tabular figures on times                                                                                                                               |
| "Continue" in the creation questions said nothing about what follows               | C16                 | "Next question"                                                                                                                                        |

Open: a few component gaps (badge dot, app mark) use 6 px, off the 4 px scale; the pointer and Tab sweep of every screen waits for the build's components, where the states are real.

### Craft bar

| #   | Result                     | Evidence                                                                                                                                                                                                                                           |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Met                        | The home's first state answers "what did my agents do and does anything need me" in the briefing sentence and the first item, without a click; the first visit opens on the creation prompt                                                        |
| C2  | Met                        | Every state has one filled button: the fix, Run now, Create draft, Save and run now, or none on purely informational states                                                                                                                        |
| C3  | Met                        | Screens use 12, 14 and 24 px (the creation flow 12, 16 and 24; sign-in 14, 16 and 28); weight and space carry the hierarchy; the squint test leaves the title and the first card or the failure panel                                              |
| C4  | Met                        | Identifiers, action names and versions appear only behind Details on the run page; times are written as people say them                                                                                                                            |
| C5  | Met                        | Every surface shows its loading, empty, error and partial states as they apply, each empty state with its action                                                                                                                                   |
| C6  | Met, with the gaps below   | Beside the references: calmer than Zapier's configuration grid, results in one place unlike Lindy, steps in sentences unlike n8n's nodes. Weaker than Linear in keyboard depth and than the category in breadth of apps, both accepted in research |
| C7  | Met                        | Dark is its own palette in the theme note; every page renders in both modes from the same tokens                                                                                                                                                   |
| C8  | Met                        | Previews use realistic names, lengths and volumes, including the longest headline cut to two lines and the 3-of-3 agent limit                                                                                                                      |
| C9  | Met                        | One accent, one tinted neutral family, status colour only beside text; 58 contrast pairs pass by script; the only colours outside the tokens belong to the preview chrome                                                                          |
| C10 | Met, with the gap above    | Spacing from the token scale; groups set apart more than their contents; content width capped at 68 characters for reading and 1120 px for pages                                                                                                   |
| C11 | Met                        | Geist and Geist Mono only; tabular figures on times; balanced titles; typographic quotes; lines held to 68 characters                                                                                                                              |
| C12 | Met                        | One overlay shadow; frames only on objects; radii 8, 12 and full, with 4 px for the smallest tiles                                                                                                                                                 |
| C13 | Met on the component sheet | Every component shows hover, active, focus-visible and disabled; the screen sweep is open (above)                                                                                                                                                  |
| C14 | Met                        | 140 and 200 ms on an ease-out curve, colour and opacity only, reduced motion respected, no motion on keyboard actions                                                                                                                              |
| C15 | Met                        | Removal that cannot be undone (deleting an agent or the account) confirms in a dialog; everything else acts at once                                                                                                                                |
| C16 | Met                        | Buttons are a verb and its object (Reconnect Chat, Run now, Open run, Next question); no filler words; realistic people, places and volumes                                                                                                        |
| C17 | Met                        | No gradients outside the skeleton shimmer, no glass or glow, one icon family, the kit themed rather than left at its defaults                                                                                                                      |

### What the critique could not judge

- Motion and live behaviour: the previews are static; step arrival, skeleton shimmer and the toast are judged in the built product.
- Real model output: result text is realistic copy; the built product shows what the model produces (A-6).

Reviewed against: 3f8b7e1

## Usability

How learnability (NFR-13) and accessibility (NFR-12) are verified, and how the screens are reviewed before they are built.

### Learnability test

Participants are first-time users of the target group (A-1). The number is the one in the quality target (NFR-13). Each works alone, without documentation, on a working increment.

| Task                                                           | Journeys | Starts from                            | Pass criterion                                | Measures                                                         |
| -------------------------------------------------------------- | -------- | -------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| Create and save an agent for a chore the participant describes | J-2, J-3 | Signed-in, first-visit home            | Saved within the time in NFR-13, without help | Success, time, number of Back and Retry uses, questions answered |
| Connect an app the draft needs                                 | J-4      | A draft with a missing connection      | Connected and returned to the draft           | Success, time                                                    |
| Run the agent and find the result                              | J-5      | Saved agent                            | Finds the result and reads one item from it   | Success, time                                                    |
| Set a schedule and say when it will next run                   | J-6      | Saved agent                            | States the next due time correctly            | Success, wrong statements                                        |
| Find out why a seeded run failed and recover                   | J-9      | A failed run with a stopped connection | Reconnects and runs again                     | Success, time, path taken                                        |

- The share of participants completing the first task within the limit is compared with the target in NFR-13.
- An optional satisfaction score (System Usability Scale) is collected after the tasks. It is reported next to task success, never instead of it.
- Findings are rated by severity and traced to a screen, pattern or message.

### Accessibility audit

| Check                                     | Journeys     | Method                                                                         |
| ----------------------------------------- | ------------ | ------------------------------------------------------------------------------ |
| Automated audit of every surface          | all          | Run against each state in the [screens](screens.md) section                    |
| Keyboard-only pass                        | J-1 to J-6   | Paths in the [accessibility and responsive](patterns.md#accessibility) section |
| Screen reader pass                        | J-1 to J-6   | One desktop and one mobile screen reader                                       |
| Enlarged text and narrow width            | J-1 to J-6   | Reflow without horizontal scrolling; text enlarged                             |
| Reduced motion and high contrast settings | All surfaces | Respected, nothing lost                                                        |
| Live region behavior                      | J-5, J-7     | A run with many events and a long chat reply do not flood announcements        |

The target is zero failures at the accessibility level (NFR-12).

### Cognitive walkthrough of the previews

Each top task walked over the rendered previews, step by step, asking at every step: will the person know what to do, see the control, recognise it as the way forward, and see that it worked?

| Task                                 | Path walked                                                                                            | Finding                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| T1 Read what agents produced         | Home, the first result card                                                                            | The result is readable on arrival; nothing to find                                                 |
| T2 See what needs me and fix it      | Home, Needs you, Reconnect Chat, Apps reconnected banner                                               | The fix names the app; after it, the banner names the agents that work again and offers Run it now |
| T3 Describe a chore and get a result | First-visit home, the prompt, a question, writing stages, draft review, Save and run now, the live run | Each step has one primary action; the sticky bar keeps Save and run now in view                    |
| T4 Run now and watch                 | Agents, Run now, the run page while running                                                            | Steps arrive as sentences; the note says the person may leave                                      |
| T5 See what runs next                | Home, Coming up; agent, Overview, Runs                                                                 | Both show the next time as a sentence; Coming up warns when a run cannot start                     |
| T6 Connect or reconnect an app       | Apps, Reconnect; or the fix on the home                                                                | One control per app, named with the app                                                            |
| T7 Change what an agent does         | Agent, Setup, Edit on one section, Save                                                                | Each part reads as a sentence before editing; edits are one section at a time                      |
| T8 Ask an agent                      | Agent, Chat                                                                                            | The boundary line says chat answers from what was read and does not act                            |
| T9 Pause or delete                   | Agents, the card's menu                                                                                | Delete is last, in the danger colour, behind a confirmation that names what is lost                |
| T10 Understand a limit               | Create agent at 3 of 3; Account                                                                        | The limit and the way out appear before any typing                                                 |

The heuristic review over the same previews found no open violation; Help and documentation stays open on CR-19.

### Think-aloud round

The owner, as the first participant, thinks aloud through T1 to T6 on the [previews](previews/index.html), without guidance; findings are rated by severity and traced to a screen, pattern or message. The learnability test above follows on the first built increment.

### Limits

- Testing with users needs a working interface, so the learnability test belongs to the first built increment. Until then only the walkthrough and heuristic review are possible.
- Real participants are reached only through the think-aloud round and the learnability test; the walkthrough is the designer's.
