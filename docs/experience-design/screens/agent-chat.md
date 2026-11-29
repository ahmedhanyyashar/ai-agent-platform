# Agent chat (SRF-7)

Serves top tasks T8. Preview: [agent-chat.html](../previews/agent-chat.html).

## Content, in priority order

1. The agent header and tabs, with Chat selected.
2. One line on what chat can do: answer from what the agent already read, never act in apps.
3. The conversation, newest at the bottom, with the runs each answer drew on.

## Primary action

Send.

## States

- A conversation, including a decline that names the boundary and points to Setup (PAT-10).
- No conversation yet: two example questions.
- Message not sent: Not sent and Retry under the message.
- Writing: the typing indicator in the agent's bubble.

## Data

Chat thread and messages, replies streamed.

## Narrow screens

Bubbles take up to 85 % of the width; the composer sits above the bottom bar.

## Components

DS-6, DS-23, DS-27, on the shell and foundations of DS-1 to DS-4 and DS-19.
