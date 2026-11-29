# CAP-9 Dashboard

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-6, CAP-5

Overview of run status, a briefing, latest results and upcoming runs.

| ID    | Requirement                                                                                                                                                                         | Acceptance                                                                                                     | Refs                     | Priority |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------ | -------- |
| FR-62 | The platform SHALL show counts of runs by status (completed, failed, running, skipped) for the dashboard status window (P-10) and the number of active agents that have a schedule. | Given runs over 10 days, when the dashboard opens, then counts include only the last 7 days.                   | ENT-7, P-10              | Must     |
| FR-63 | The platform SHALL show a briefing of the briefing window (P-13) that states only facts present in the user's run records.                                                          | Given a fixed set of run records, when the briefing is generated, then every statement maps to a record.       | A-6, ENT-7, P-13         | Should   |
| FR-64 | The platform SHALL show the latest results (P-11) and the next scheduled runs (P-12) by due time.                                                                                   | Given 8 results and 8 scheduled agents, when opened, then 5 of each appear in recency and due-time order.      | ENT-9, ENT-6, P-11, P-12 | Must     |
| FR-65 | WHEN the user has no agents, the platform SHALL show an empty state offering agent creation.                                                                                        | Given an account with no agents, when the dashboard opens, then the empty state with a create action shows.    | J-1                      | Must     |
| FR-66 | WHEN a run fails, the platform SHALL show an in-product notification until the user views the run.                                                                                  | Given a failed run, when the user opens the dashboard, then a notification links to it and clears once viewed. | A-11, D-23               | Must     |
| FR-67 | Each dashboard item SHALL link to its agent or run.                                                                                                                                 | Given any dashboard item, when chosen, then the related agent or run opens.                                    | ENT-2, ENT-7             | Must     |

Reviewed against: 7c46060
