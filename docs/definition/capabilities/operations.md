# CAP-11 Operations

Serves: OBJ-2 · Release: 1 · Depends on: CAP-1, CAP-6

Service health, support lookup, suspension and audit for operators.

| ID    | Requirement                                                                                                                                    | Acceptance                                                                                                              | Refs         | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------ | -------- |
| FR-72 | The platform SHALL give operators a service view of the share of scheduled runs started on time, run failures by reason code, and queue depth. | Given recent runs, when an operator opens the view, then these three measures show for a chosen period.                 | OBJ-2, ACT-3 | Must     |
| FR-73 | WHEN an operator looks up an account, the platform SHALL show run metadata and failure reasons and SHALL NOT show result or chat content.      | Given an account with results and chat, when an operator views it, then no result or chat content appears.              | BR-28, Q-16  | Must     |
| FR-74 | WHEN an operator suspends or reinstates an account, the platform SHALL apply the account rules and record who acted, when and why.             | Given a suspension with a reason, when applied, then sign-in is refused and the record names operator, time and reason. | BR-25, ENT-1 | Must     |
| FR-75 | The platform SHALL keep an audit trail of operator actions that operators cannot edit or delete.                                               | Given any operator action, when the trail is read, then the action appears and cannot be altered by an operator.        | ACT-3        | Must     |
| FR-76 | WHEN an operator disables an app, the platform SHALL treat connections to it as not valid for runs.                                            | Given a disabled app, when a dependent agent is due, then the run is skipped with the connection reason.                | ENT-4, BR-12 | Should   |
