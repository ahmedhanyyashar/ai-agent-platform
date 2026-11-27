Rules hold regardless of interface. Numbers come from the assumptions named in the last column.

| ID    | Rule                                                                                                                                                                                                              | Applies to                         | Basis |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----- |
| BR-1  | An agent, connection, run, result and chat belong to exactly one account. Only that account's user can read or change them.                                                                                       | ENT-2, ENT-5, ENT-7, ENT-9, ENT-11 | A-2   |
| BR-2  | An agent may use only connections owned by its owner.                                                                                                                                                             | ENT-2, ENT-5                       | none  |
| BR-3  | An agent may perform only actions its skills permit. Any other attempted action is refused and recorded as a run event.                                                                                           | ENT-3, ENT-8                       | A-5   |
| BR-4  | An agent whose skills require an app without a valid connection is "needs connection". It may be saved but cannot run.                                                                                            | ENT-2, ENT-5                       | none  |
| BR-5  | Saving an agent requires name, objective, instructions and output format. The schedule defaults to manual only.                                                                                                   | ENT-2, ENT-6                       | none  |
| BR-6  | An agent has at most one queued or running run. A due scheduled run that finds one is skipped and recorded.                                                                                                       | ENT-7                              | none  |
| BR-7  | A paused agent starts no runs, manual or scheduled.                                                                                                                                                               | ENT-2                              | none  |
| BR-8  | A run longer than the run time limit (P-1) is stopped and failed with reason "timed out".                                                                                                                         | ENT-7                              | A-8   |
| BR-9  | A finished run, its events and its result cannot be edited.                                                                                                                                                       | ENT-7, ENT-8, ENT-9                | none  |
| BR-10 | Every saved change to an agent creates a new configuration version. A run uses the version current when it started and records it.                                                                                | ENT-2, ENT-7                       | none  |
| BR-11 | Deleting an agent cancels its active run and removes its schedule, runs, results and chat.                                                                                                                        | ENT-2                              | none  |
| BR-12 | Losing or removing a connection marks dependent agents "needs connection". Their due runs are skipped and recorded, and the user is notified in the product.                                                      | ENT-5, ENT-2                       | A-11  |
| BR-13 | An account may hold at most the agents quota (P-7) and have at most the runs quota (P-8) queued per calendar month (UTC). Beyond a quota the action is refused and the quota is named. Skipped runs do not count. | ENT-13, ENT-14                     | A-3   |
| BR-14 | Recurrences are evaluated in the schedule's timezone and keep local time across daylight changes.                                                                                                                 | ENT-6                              | A-7   |
| BR-15 | A scheduled run that cannot start within the missed-run window (P-2) of its due time is skipped and recorded as missed. It is not made up later.                                                                  | ENT-6, ENT-7                       | none  |
| BR-16 | A creation session asks at most the clarification limit (P-3) questions. Changing an earlier answer does not count as a new question. After the limit it generates a draft that states its assumptions.           | ENT-10                             | none  |
| BR-17 | Nothing executes from a draft. An agent exists only after the user saves.                                                                                                                                         | ENT-10, ENT-2                      | none  |
| BR-18 | Chat may read from connected apps. It never creates, changes, deletes or sends anything in them.                                                                                                                  | ENT-11                             | A-13  |
| BR-19 | Credentials of connections never appear in the interface, instructions, events, results or chat.                                                                                                                  | ENT-5                              | none  |
| BR-20 | Runs, events, results and chat messages are deleted after the run history retention (P-5).                                                                                                                        | ENT-7, ENT-8, ENT-9, ENT-12        | A-9   |
| BR-21 | A browsing agent never signs in to a site, enters payment details, or submits a purchase.                                                                                                                         | ENT-7                              | A-12  |
| BR-22 | A run is completed only when its result contains every section of the agent's output format with the declared type. Otherwise it fails with reason "invalid result".                                              | ENT-9, ENT-2                       | A-6   |
| BR-23 | A run that fails with a transient failure is retried up to the automatic retry count (P-9). The retry belongs to the same run and counts once toward the quota.                                                   | ENT-7, ENT-14                      | none  |
| BR-24 | Deleting an account removes all its data within the deletion deadline (P-6).                                                                                                                                      | ENT-1                              | none  |
| BR-25 | A suspended account cannot sign in and its agents start no runs.                                                                                                                                                  | ENT-1                              | none  |
| BR-26 | A connection requests only the permissions needed by the skills that use the app.                                                                                                                                 | ENT-5, ENT-3                       | none  |
| BR-27 | A one-time schedule must lie in the future. A recurrence has a unit (daily, weekly on chosen days, monthly on a day) and a time of day.                                                                           | ENT-6                              | none  |
| BR-28 | Operators never see result or chat content. They see run metadata and failure reasons.                                                                                                                            | ENT-9, ENT-12                      | none  |
| BR-29 | A creation session that is neither saved nor discarded is deleted after the unsaved session retention (P-4).                                                                                                      | ENT-10                             | A-18  |
| BR-30 | Pausing an agent or suspending an account cancels its queued runs, and runs in progress finish. Requesting account deletion cancels queued and in-progress runs, and no run starts afterwards.                    | ENT-2, ENT-1, ENT-7                | none  |
| BR-31 | A run whose connection becomes invalid while it runs fails at once with reason connection_invalid.                                                                                                                | ENT-5, ENT-7                       | none  |

## Parameters

Each behavioral value is stated here once. Rules, lifecycles, requirements and UX cite the ID. Acceptance criteria may use the value as a test example.

| ID   | Parameter                      | Value | Unit      | Source |
| ---- | ------------------------------ | ----- | --------- | ------ |
| P-1  | Run time limit                 | 15    | minutes   | A-8    |
| P-2  | Missed-run window              | 15    | minutes   | A-18   |
| P-3  | Clarification question limit   | 5     | questions | A-18   |
| P-4  | Unsaved session retention      | 7     | days      | A-18   |
| P-5  | Run history retention          | 90    | days      | A-9    |
| P-6  | Account deletion deadline      | 30    | days      | A-18   |
| P-7  | Agents quota                   | 3     | agents    | A-3    |
| P-8  | Runs quota per month           | 100   | runs      | A-3    |
| P-9  | Automatic retries per run      | 1     | retry     | A-18   |
| P-10 | Dashboard status window        | 7     | days      | A-18   |
| P-11 | Dashboard latest results shown | 5     | results   | A-18   |
| P-12 | Dashboard upcoming runs shown  | 5     | runs      | A-18   |
| P-13 | Briefing window                | 24    | hours     | A-18   |
| P-14 | Expired data purge delay       | 24    | hours     | A-18   |
| P-15 | Cost ceiling per completed run | 0.10  | USD       | A-15   |
