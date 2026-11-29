# CAP-8 Agent chat

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6

Read-only conversation with an agent about its work.

| ID    | Requirement                                                                                                                                              | Acceptance                                                                                                              | Refs          | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------- | -------- |
| FR-57 | WHEN the user opens an agent's chat, the platform SHALL show its thread, creating the thread if none exists.                                             | Given an agent without a thread, when chat opens, then an empty thread exists.                                          | ENT-11        | Must     |
| FR-58 | WHEN the user sends a message, the platform SHALL answer using the agent's configuration, its run history and read access to the agent's connected apps. | Given a question about the agent's task, when sent, then the answer reflects its objective and instructions.            | BR-18, ENT-12 | Must     |
| FR-59 | IF a message asks for a create, change, delete or send action in an app, THEN the platform SHALL decline in chat and point to running the agent.         | Given "send a message to the team", when sent in chat, then nothing is sent and the answer points to running the agent. | BR-18, A-13   | Must     |
| FR-60 | WHEN the user asks about the latest run, the platform SHALL answer with its status, result, failure reason and actions taken as recorded.                | Given a failed latest run, when asked what happened, then the answer states the recorded reason code and explanation.   | ENT-7, ENT-8  | Must     |
| FR-61 | IF an answer needs an app whose connection is not valid, THEN the platform SHALL say which connection and how to restore it.                             | Given a revoked connection, when asked for data from it, then the answer names it and points to reconnecting.           | BR-4          | Must     |

Reviewed against: 7c46060
