The order follows dependencies and risk: the walking skeleton first, the spikes that prove the riskiest design choices before the slices that rely on them, then the core path, unattended runs, control and operations, hardening and release readiness. Release 2 follows release 1.

```mermaid
flowchart LR
  i1["Increment 1: skeleton and foundations"] --> i2["Increment 2: core path"]
  i2 --> i3["Increment 3: unattended runs"]
  i3 --> i4["Increment 4: control and operations"]
  i4 --> i5["Increment 5: hardening and verification"]
  i5 --> i6["Increment 6: release readiness"]
  i6 --> i7["Increment 7: release 2"]
```

## Increments

| Increment                    | Purpose                                                  | Slices in order                                                                    | Spikes                        | Exit criteria                                                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 Skeleton and foundations   | Prove the architecture end to end and the pipeline       | SL-1, SL-3, SL-4, SL-2                                                             | SP-3, SP-1, SP-2, SP-4, SP-11 | A no-op run crosses every unit and shows live in the browser on staging; isolation tests exist and fail when a policy is removed; telemetry is in place                                          |
| 2 Core path                  | A user can create an agent and run it by hand            | SL-5, SL-9, SL-6, SL-7, SL-8, SL-10, SL-11, SL-12, SL-13, SL-14, SL-47, SL-49      | SP-7, SP-5, SP-6, SP-10       | On staging a visitor tries the demo, creates an agent from a template or a prompt on the sample workspace, saves, runs it, watches events live and reads the result; the owner connects GitHub   |
| 3 Unattended runs            | Agents run without the user present and the user is told | SL-15, SL-16, SL-17, SL-18, SL-19, SL-20, SL-21, SL-22, SL-23, SL-24               | SP-9, SP-8                    | A scheduled agent runs unattended; failures and lost connections notify; the dashboard shows results; chat answers read-only                                                                     |
| 4 Control and operations     | Limits, operators and data lifecycle                     | SL-25, SL-26, SL-27, SL-28, SL-29, SL-48                                           | none                          | Quotas enforced, accounts suspended and deleted completely, operators work without seeing content, expired data purged                                                                           |
| 5 Hardening and verification | Evidence for every quality target                        | SL-41, SL-30, SL-31, SL-32, SL-33, SL-34, SL-35, SL-36, SL-37, SL-38, SL-39, SL-40 | none                          | Every suite in the [verification plan](verification-plan.md) section has run with a recorded result; load and burst pass; accessibility shows zero failures; the learnability result is reported |
| 6 Release readiness          | Ready to expose to users                                 | SL-50, SL-42, SL-43, SL-44                                                         | none                          | Go or no-go recorded with evidence and accepted risks                                                                                                                                            |
| 7 Release 2                  | Browsing and the Google and Outlook adapters             | SL-45, SL-51, SL-46                                                                | none                          | Browsing behind its switch; suites extended and green                                                                                                                                            |

## Critical path

The longest chain of blockers is SL-1, SL-3, SL-5, SL-9, SL-11, SL-12, SL-18, SL-26, SL-28, SL-37, SL-39, SL-44. A delay on any of them delays release 1.

## Order flexibility

With one implementer and one slice in progress (PD-3), "parallel" means only that the order is free. After SL-1, SL-2, SL-3 and SL-4 can go in any order that respects the blockers, and spikes run between slices. Verification slices SL-30 to SL-32 are finished in increment 5, but their first cases are written with the slices they test: two-account tests in SL-3, adversarial cases in SL-7.

## Why this order

- Isolation and credential handling are the top quality drivers, so SL-3, SL-6 and SL-7 come before most features.
- The claim mechanism, the live streams and the gateway are the least proven choices, so SP-1, SP-2 and SP-5 come first.
- Unattended runs are the promise of the product, so they follow the core path and before anything that only wraps them.
- Hardening comes last, but each slice already carries its own tests, so it adds suites and measurement rather than first tests.

Reviewed against: 7c46060
