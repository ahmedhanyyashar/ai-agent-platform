Every entity has one owning component and lives in the primary data store unless stated. All tenant rows carry the account id, are read through account-scoped repositories and are protected by row-level isolation (AD-2).

## Entities

| Entity           | Ref    | Owner   | Isolation                                                         | Retention and deletion                                              | Immutability and versioning                                                                           |
| ---------------- | ------ | ------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Account          | ENT-1  | COMP-3  | The row is the tenant                                             | Deleted by the account deletion pipeline within the deadline in P-6 | Status changes are audited                                                                            |
| Agent            | ENT-2  | COMP-4  | Account id on every row                                           | Removed with its runs on delete (BR-11)                             | Each saved change is a new immutable version row; the agent row points at the current version (BR-10) |
| Skill            | ENT-3  | COMP-4  | Belongs to a configuration version                                | With its version                                                    | Immutable with its version                                                                            |
| App              | ENT-4  | COMP-6  | Shared catalog, not tenant data; changed only by operators        | Kept                                                                | Versioned catalog entries so a run's permission snapshot stays valid                                  |
| Connection       | ENT-5  | COMP-6  | Account id; credentials only in the vault, keyed by connection id | Credentials destroyed on disconnect and account deletion (FR-29)    | Status changes recorded                                                                               |
| Schedule         | ENT-6  | COMP-7  | Account id; due-time index                                        | With the agent                                                      | Changed in place; each due occurrence is recorded by the run or skip it created                       |
| Run              | ENT-7  | COMP-8  | Account id; partitioned by creation time                          | Purged by partition after the retention in P-5 (BR-20)              | Terminal rows never updated (BR-9); non-terminal rows change only through the state machine           |
| Run event        | ENT-8  | COMP-8  | Account id; partitioned by time                                   | Same partitions as runs                                             | Append only; sequence number per run, also the cursor for live updates (AD-9)                         |
| Result           | ENT-9  | COMP-8  | Account id                                                        | With the run                                                        | Written once on completion; structured sections stored as validated data                              |
| Creation session | ENT-10 | COMP-5  | Account id                                                        | Removed after the retention in P-4 or on discard                    | Draft changes in place until saved                                                                    |
| Chat thread      | ENT-11 | COMP-11 | Account id                                                        | With the agent                                                      | Created once                                                                                          |
| Chat message     | ENT-12 | COMP-11 | Account id                                                        | Purged after the retention in P-5                                   | Append only                                                                                           |
| Plan             | ENT-13 | COMP-3  | Shared catalog                                                    | Kept                                                                | Changed by operators; accounts reference it                                                           |
| Usage counter    | ENT-14 | COMP-8  | Account id, one row per calendar month (UTC)                      | With the account                                                    | Incremented only inside the transaction that queues a run                                             |

Notifications, audit records and model usage records are added by CR-1, CR-2 and CR-3 and follow the same isolation and retention rules as runs.

## Access rules

- Repositories take the account context from the request or run, never from client input.
- The store enforces isolation again with row-level policies keyed to the account context set per transaction.
- The worker and the action gateway use separate database identities; the gateway reads only the permission snapshot and writes only events.
- Operators use views that exclude content columns (BR-28).

## Time partitioning

Runs, events and messages are partitioned by creation time. Expiry drops whole partitions after the retention (P-5) plus the purge delay (P-14), which avoids row-by-row deletion at the planned scale (A-14).

## Account kinds

An account is a demo account or a full account. A demo account holds only sample apps and is deleted with all its data P-18 hours after creation (BR-34); full accounts exist only for identities on an allow-list held in configuration (BR-35). The daily run cap (P-16) is counted from the runs queued in the current UTC day. The count of open support items is recorded by an operator with its time and author.

## Deletion and backups

Deleting an account removes its rows by pipeline and destroys its connection credentials. Backups are retained for less than the deletion deadline (P-6), so deleted data leaves them on its own (AD-13).

Reviewed against: 7c46060
