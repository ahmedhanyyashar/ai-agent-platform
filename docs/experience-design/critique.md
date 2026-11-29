The design-lead critique of the previews: each round reviewed the rendered previews at 1440 and 390 px in light and dark, beside the category references in [research](research/competitive.md), against the [principles](principles.md), the top tasks in [inputs](inputs.md), the ten usability heuristics and the stage's craft bar.

## Round 1: home, run, agents

| Finding                                                                                       | Against           | Change                                                                                                                  |
| --------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| The run page's title was a time, so the person read the breadcrumb to know which agent it was | C1, Results first | The agent's name is the title; when, how it started and how long it took form the meta line; the back link goes to Runs |
| "Open in Mail" repeated as text after every result line made the result noisy                 | C3, Show the work | A quiet open-in-app icon link with its name as title and accessible name                                                |
| App marks on agent cards rendered as bare 12 px icons without their tile                      | C6                | The tile style applies wherever an app mark appears                                                                     |
| The Agents page carried a second filled Create agent beside the sidebar's                     | C2                | The header button is removed; Create agent stays in the shell and in the empty state                                    |

## Round 2: shell, agent page, creation

| Finding                                                                                                                                                   | Against                   | Change                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The shell's filled Create agent competed with each page's own primary action (Run now, Reconnect Chat), so screens had two filled buttons                 | C2, Quiet until needed    | The shell's Create agent is a secondary button and the phone bar's Create an accent-soft tile (DS-19); the page's primary is the only filled button on screen |
| Draft review put Save and run now below the fold, though it is the step that delivers the first result in the same sitting (moment of value, first visit) | C1, Describe, then refine | A sticky action bar at the foot of the flow with "Nothing runs until you save"                                                                                |
| The running run's meta line said "running" twice                                                                                                          | C4                        | "Running for 18 seconds · started by you"                                                                                                                     |

## Round 3: lists and remaining surfaces

| Finding                                                                                             | Against                | Change                                                                  |
| --------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------- |
| Status badges of different widths left agent names ragged in run lists, slowing a scan for failures | C3, Quiet until needed | A fixed status column in run lists on wide screens; rows wrap on phones |

## Craft bar

| #   | Result                   | Evidence                                                                                                                                                                                                                                           |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Met                      | The home's first state answers "what did my agents do and does anything need me" in the briefing sentence and the first item, without a click; the first visit opens on the creation prompt                                                        |
| C2  | Met                      | Every state has one filled button: the fix, Run now, Create draft, Save and run now, or none on purely informational states                                                                                                                        |
| C3  | Met                      | Screens use 12, 14 and 20 px (the creation flow 12, 16 and 20; sign-in 14, 16 and 28); weight and space carry the hierarchy; the squint test leaves the title and the first card or the failure panel                                              |
| C4  | Met                      | Identifiers, action names and versions appear only behind Details on the run page; times are written as people say them                                                                                                                            |
| C5  | Met                      | Every surface shows its loading, empty, error and partial states as they apply, each empty state with its action                                                                                                                                   |
| C6  | Met, with the gaps below | Beside the references: calmer than Zapier's configuration grid, results in one place unlike Lindy, steps in sentences unlike n8n's nodes. Weaker than Linear in keyboard depth and than the category in breadth of apps, both accepted in research |
| C7  | Met                      | Dark is its own palette in the theme note; every page renders in both modes from the same tokens                                                                                                                                                   |
| C8  | Met                      | Previews use realistic names, lengths and volumes, including the longest headline cut to two lines and the 3-of-3 agent limit                                                                                                                      |

## What the critique could not judge

- Motion and live behaviour: the previews are static; step arrival, skeleton shimmer and the toast are judged in the built product.
- Real model output: result text is realistic copy; the built product shows what the model produces (A-6).

Reviewed against: 3f8b7e1
