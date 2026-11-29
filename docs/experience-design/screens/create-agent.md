# Create agent (SRF-3)

Serves top tasks T3, T10. Preview: [create-agent.html](../previews/create-agent.html).

## Content, in priority order

1. The question "What chore should an agent do for you?" and a large prompt field with an example.
2. A hint on what to say: what to read, what to produce and when.
3. Four templates, each saying what it delivers.

## Primary action

Create draft.

## States

- Describe the chore.
- A clarifying question: one at a time, options as a radio group with "Something else", Skip, and the original sentence above (PAT-1).
- Writing the draft: named stages with the current one live, and Cancel (PAT-2, DS-13, CR-13).
- Could not write a draft: the cause, the description kept, Try again.
- At the agent limit: the limit and the way out, before any typing (PAT-11).

## Data

Creation sessions: submit, next question, answer, draft; progress and cancel (CR-13).

## Narrow screens

The focused flow keeps its single column; options and templates stack.

## Components

DS-5, DS-6, DS-7, DS-12, DS-13, on the shell and foundations of DS-1 to DS-4 and DS-19.
