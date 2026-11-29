How a run is scheduled, started, protected and finished. The hard choices are recorded in AD-4 (claims in the store), AD-5 (a runtime that holds no credentials), AD-6 (permission snapshot and run token) and AD-7 (retries and side effects).

## State changes and who performs them

Each state change is one transaction and stays correct when repeated or interrupted.

| Change                         | Performed by | Mechanism                                                                                                                                                              | When repeated or interrupted                                                                                                  |
| ------------------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Schedule due to run queued     | COMP-7       | Claim due schedules in batches that skip rows other workers hold; check the guards (BR-4, BR-6, BR-7, BR-13, BR-25); insert the run; count the quota; advance next due | A uniqueness constraint on schedule and due time makes a repeat a no-op; a crash rolls back and the schedule is claimed again |
| Schedule due to run skipped    | COMP-7       | The same transaction inserts a skipped run with its reason; runs past the missed window are recorded as missed (BR-15)                                                 | Same                                                                                                                          |
| Manual request to run queued   | COMP-8       | The same guards and quota count in one transaction                                                                                                                     | An idempotency key makes a repeated request return the first run                                                              |
| Queued to running              | COMP-8       | A worker claims the run and takes a lease with a deadline; heartbeats extend it                                                                                        | A lease that expires returns the run to the retry rule                                                                        |
| Running to completed           | COMP-8       | Validate the result against the output format, write the result and the terminal status together (BR-22)                                                               | A repeated terminal write is rejected (BR-9)                                                                                  |
| Running to failed              | COMP-8       | Map the cause to a reason code, write status and explanation together (FR-47)                                                                                          | Same                                                                                                                          |
| Queued or running to cancelled | COMP-8       | Set a cancel flag; the runtime stops between steps; the gateway refuses new actions for the run                                                                        | Cancelling twice changes nothing                                                                                              |

## Scheduler

1. Every tick, select due schedules ordered by due time, taking account fairness into consideration, and claim a batch without waiting on rows other instances hold.
2. For each claimed schedule, in one transaction: evaluate the guards, create the run as queued or skipped, count the quota for queued runs (FR-51), compute the next due time in the schedule's timezone using a maintained time zone database (BR-14), and release the claim.
3. Use the store's clock for due times and lease deadlines, never a worker's clock.
4. A daily reconciliation compares due schedules with the runs and skips recorded for them and reports any gap (NFR-5).

## Concurrency and fairness

- A partial uniqueness constraint allows at most one non-terminal run per agent (BR-6). A second attempt fails the insert and is recorded as a skip or a refusal.
- Claim batches rotate across accounts, so one account's burst cannot starve others (TH-15).
- The runtime is non-blocking: a run mostly waits on the reasoning service, so one worker holds many runs (AD-4).

## Journal and leases

- The runtime writes an intent event before each action and an outcome event after it. Intent without outcome after a failure is an unknown outcome (AD-7).
- A watchdog fails runs whose lease expired or whose time limit (P-1) passed, with reason timed_out or service_error. Every run reaches a terminal state (NFR-6).
- A run that crashes its worker repeatedly stops at the retry count (P-9) and fails with service_error, so one poison run cannot loop.

## Retries and side effects

BR-23 retries a transient failure up to the count in P-9. A retry must not repeat a side effect (CR-4).

| Step kind                                                                | After a transient failure                                                                    |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Read action                                                              | Repeat the step                                                                              |
| Model call                                                               | Repeat the step                                                                              |
| Write action on an app that supports idempotency keys                    | Repeat with the same key                                                                     |
| Write action on an app without idempotency, outcome known to have failed | Repeat the step                                                                              |
| Write action on an app without idempotency, outcome unknown              | Do not repeat. Record the unknown outcome and fail the run with app_error and an explanation |

D-28 is answered for release 1: no compensation. External apps seldom support undo, so a cancelled or failed run leaves its actions in place and shows them in its events (FR-48).

## Permission enforcement

```mermaid
sequenceDiagram
  participant S as COMP-7 Scheduler
  participant D as COMP-15 Data store
  participant O as COMP-8 Orchestrator
  participant R as COMP-9 Runtime
  participant G as COMP-10 Action gateway
  S->>D: claim due schedules, create runs, advance next due
  O->>D: claim a queued run and take a lease
  O->>R: start with the permission snapshot and a run token
  R->>G: action request with the run token
  G->>D: check snapshot, journal intent
  G-->>R: result, or refusal recorded as an event
  R->>O: result in the output format
  O->>D: validate, finish the run, release the lease
```

- The permission snapshot is taken from the configuration version's skills when the run starts. The model cannot add to it (BR-3).
- The run token is bound to run, account and configuration version, expires with the lease and is accepted only by the gateway (AD-6).
- Chat uses the same gateway in read-only mode (BR-18).
- If the connection becomes invalid during the run, the gateway reports it and the run fails with connection_invalid (BR-31, FR-86).

## Output validation

The runtime returns sections. The orchestrator checks names, order and types against the output format, which is an ordered list of named typed sections (D-15). A missing or mistyped section fails the run with invalid_result and no result is stored.

## Cancellation and state changes elsewhere

- Pausing an agent or suspending an account cancels its queued runs and lets running runs finish (BR-30, FR-85).
- Deleting an account cancels queued and running runs and no run starts afterwards (FR-87).
- Deleting an agent cancels its active run (BR-11).

## Other state machines

Each has one owner and is safe to repeat or interrupt.

| Lifecycle                                                      | Owner  | Safe when repeated or interrupted                                                                                                                                                                             |
| -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent: save, edit, pause, resume, delete                       | COMP-4 | Each change is one transaction with an expected-version check, so a double submit changes nothing twice; deletion is a resumable pipeline that cancels the active run first                                   |
| Connection: authorize, expire, revoke, reauthorize, disconnect | COMP-6 | The authorization callback is single-use; status changes are idempotent; disconnect destroys credentials first, then marks the connection, and can be retried                                                 |
| Creation session: clarify, generate, save, discard             | COMP-5 | Answers are keyed by question, so a repeat overwrites itself; save creates the agent and closes the session in one transaction                                                                                |
| Account: suspend, reinstate, delete                            | COMP-3 | Suspension and reinstatement are idempotent; deletion is a resumable pipeline that records progress and finishes within the deadline in P-6; a demo account past its lifetime (P-18) enters the same pipeline |

## Skipped runs

D-31 is answered: every skipped occurrence is stored as a run with its reason, so history is complete. The dashboard module groups consecutive identical skips for display.

## Failure modes

| Failure                            | Detected by              | Outcome                                                                   | Refs         |
| ---------------------------------- | ------------------------ | ------------------------------------------------------------------------- | ------------ |
| Worker crashes during a run        | Lease expiry             | Retry per the rule, else failed with service_error                        | NFR-6, TH-16 |
| Scheduler crashes mid-tick         | Transaction rollback     | Schedules claimed again on the next tick                                  | NFR-5        |
| Two schedulers act at once         | Uniqueness constraint    | One insert wins, the other is a no-op                                     | TH-18        |
| Reasoning service unavailable      | Model gateway timeout    | Transient failure, retried; then failed with service_error                | FR-52, TH-17 |
| App slow or unavailable            | Adapter timeout          | Transient failure for reads; unknown outcome rule for writes              | AD-7, TH-17  |
| Connection becomes invalid mid-run | Gateway                  | Run failed with connection_invalid; dependent agents marked; notification | BR-31, BR-12 |
| Store failover                     | Health checks            | In-flight transactions retry; leases extend on reconnect                  | NFR-4        |
| Clock differences between hosts    | Store clock is authority | No effect on due times or deadlines                                       | NFR-3        |
| Vault unavailable                  | Gateway                  | Fails closed: no action runs without credentials                          | TH-5         |
| Round-time burst                   | Claim lag metric         | Workers scale out; claims stay fair; excess waits in the queue            | NFR-3, CR-7  |
