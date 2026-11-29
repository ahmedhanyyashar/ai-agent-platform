# Run (SRF-9)

Serves top tasks T1, T2, T4. Preview: [run-detail.html](../previews/run-detail.html).

## Content, in priority order

1. The agent as the title and when, how it started and how long it took as the meta line.
2. What matters first (PAT-5): the result when it completed, the failure panel when it failed, the live steps while it runs.
3. What the agent did: numbered steps as sentences with the app and links (CR-21); identifiers behind Details.
4. A facts column: the agent, the apps used, the next run, Ask about this run.

## Primary action

By outcome: Run again when completed; the cause's fix (for example Reconnect Chat) when failed; Cancel run while running.

## States

- Completed.
- Running, with steps arriving live and a note that the person can leave.
- Failed, naming the app at fault so the agent is not blamed.
- Partly completed: what worked, what did not, and the result that exists.
- Live updates interrupted, with Reconnect (PAT-15).

## Data

Run, events after a cursor with the live stream, result.

## Narrow screens

The facts column moves under the steps; the failure panel's actions go full width.

## Components

DS-8, DS-12, DS-15, DS-20, DS-22, on the shell and foundations of DS-1 to DS-4 and DS-19.
