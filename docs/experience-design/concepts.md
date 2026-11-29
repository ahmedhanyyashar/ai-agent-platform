Three structurally different concepts of the home and the top-task screen (the run page, where T1, T2 and T4 end), each a rough rendered preview in `previews/concepts/`. Greys only, so the structure is judged and not the look.

## Concept A: results feed

[`a-results-feed.html`](previews/concepts/a-results-feed.html). Outcome-centred. The home opens with one sentence of what happened, then a "Needs you" block, then a feed of result cards newest first, each with its useful part and one line of what the agent did. The run page is the result first, then the steps.

| Judged against  | Finding                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Answers it directly: results are readable on the home without a click, and what needs you is first                     |
| Principles      | Results first and Quiet until needed both hold; Show the work holds through the "what it did" line                     |
| Top tasks       | T1 and T2 at zero and one click. T5 (what runs next) has no place; it must be found on each agent                      |
| Weakness        | A long feed buries older agents; with three agents (P-7) a feed of one week is short, but nothing tells what is coming |

## Concept B: agent board

[`b-agent-board.html`](previews/concepts/b-agent-board.html). Object-centred. The home is a grid of agent cards: status, last result headline, next run, a Run now button; a failing card carries its fix. The run opens as a panel over the board.

| Judged against  | Finding                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Partly: one headline per agent, so reading a result still takes a click; a fresh result and a week-old one look the same            |
| Principles      | Results first only in part; the card is the agent, not what it produced. Quiet until needed holds for the failing card              |
| Top tasks       | T4 at one click, T5 visible on each card. T1 needs a click per agent                                                                |
| Weakness        | It is the category's grid (the Zapier pattern) and drifts toward configuration on the card; the panel run page is cramped on phones |

## Concept C: day timeline

[`c-day-timeline.html`](previews/concepts/c-day-timeline.html). Timeline-centred. The home is today as a vertical timeline: past runs with their results above a "now" line, upcoming runs below. The run page is a timeline of steps ending in the result.

| Judged against  | Finding                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Good for "what happened and what is next" in one view; a failure at 06:00 sits in order, so it is not first when a later run succeeded |
| Principles      | Quiet until needed fails: urgency is ordered by time, not by need. Show the work holds strongly on the run page                        |
| Top tasks       | T5 is the best of the three; T2 is weaker                                                                                              |
| Weakness        | Days with no runs leave an empty timeline; agents that run weekly fall off "today"                                                     |

## Merged direction

The home takes A's structure: a one-sentence briefing, "Needs you" first with the fix on each item, then the latest results readable in place. From C it takes "Coming up", a short timeline of the next runs, in a second column on wide screens and after the results on phones. From B it takes the agent card, which becomes the Agents list: each card says what the agent produces (its last result headline), when it runs next, and its health. The run page takes A's order (result or failure first) with C's steps as a numbered list of sentences. Recorded as ED-14.

Reviewed against: 3f8b7e1
