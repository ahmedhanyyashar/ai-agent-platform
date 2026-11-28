# CAP-10 Usage limits

Serves: OBJ-5 · Release: 1 · Depends on: CAP-1

Plan quotas and their enforcement.

| ID    | Requirement                                                                                                                      | Acceptance                                                                                                                                       | Refs                | Priority |
| ----- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | -------- |
| FR-68 | The platform SHALL show the user's plan and current usage against each quota.                                                    | Given 2 agents and 40 runs this month, when the plan view opens, then it shows 2 of 3 agents and 40 of 100 runs.                                 | ENT-13, ENT-14, Q-1 | Must     |
| FR-69 | IF an action would exceed a quota, THEN the platform SHALL refuse it and name the quota and, for the runs quota, when it resets. | Given 100 runs queued this month, when another run is requested, then it is refused naming the runs quota and the first day of next month (UTC). | BR-13               | Must     |
| FR-70 | WHEN a new calendar month (UTC) begins, the platform SHALL reset the runs-per-month usage for every account.                     | Given usage of 100 on the last day, when the month changes, then usage is 0.                                                                     | BR-13, ENT-14       | Must     |
| FR-71 | WHERE an operator changes a plan's quota values, the platform SHALL apply them to accounts on that plan from their next action.  | Given the agents quota raised from 3 to 5, when a user with 3 agents creates one, then it is allowed.                                            | ACT-3, ENT-13       | Should   |
