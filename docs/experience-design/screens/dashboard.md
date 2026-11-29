# Home (SRF-2)

Serves top tasks T1, T2, T5, T3 when empty. Preview: [dashboard.html](../previews/dashboard.html).

## Content, in priority order

1. A greeting and the briefing sentence: how many agents ran and whether anything needs the person (PAT-8).
2. Needs you: one item per failed run, lost connection or near limit, each with its one fix (DS-25); "All clear" when empty.
3. Latest results: a result card per recent run, the useful part readable in place (PAT-16, CR-20).
4. Coming up: the next runs as a short timeline, with a warning on a run that cannot start.

## Primary action

The fix on the first needs-you item; with nothing to fix, opening the newest result.

## States

- Something needs you, with results.
- All clear, with results.
- First visit, no agents: the creation prompt and four templates (FR-65).
- Agents saved, no runs yet: the next run and Run now.
- Loading: skeletons in the final shape.
- One section could not load: that section's banner with Try again, the rest shown (PAT-7).

## Data

Dashboard summary with the first section of each latest result (CR-20), notifications, live account updates.

## Narrow screens

One column: briefing, Needs you, Latest results, then Coming up. The bottom bar replaces the sidebar.

## Components

DS-8, DS-9, DS-16, DS-18, DS-20, DS-21, DS-25, on the shell and foundations of DS-1 to DS-4 and DS-19.
