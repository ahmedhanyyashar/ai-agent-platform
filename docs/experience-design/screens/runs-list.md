# Runs (SRF-8)

Serves top tasks T2, T4. Preview: [runs-list.html](../previews/runs-list.html).

## Content, in priority order

1. Status filters with counts (DS-28).
2. Runs grouped by day, newest first: status, the agent, what the run produced or why it stopped in a phrase, how it started and when.
3. Repeated skips folded into one row (FR-104).

## Primary action

Opening a run.

## States

- All runs.
- A filter with no runs: what that means and Show all runs.
- No runs yet: what a run is and Run an agent.
- Loading and an error banner with Try again (PAT-7).

## Data

Runs with filters, cursor paging.

## Narrow screens

Rows stack status above the agent and phrase; filters scroll sideways inside their own row only.

## Components

DS-8, DS-10, DS-16, DS-21, DS-28, on the shell and foundations of DS-1 to DS-4 and DS-19.
