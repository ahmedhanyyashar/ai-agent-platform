Topology named by capability, not provider (AD-15). Every capability below is offered by several providers or can be self-run.

```mermaid
flowchart TB
  client["Browsers"] --> cdn["Static delivery and edge"]
  cdn --> api["Next.js application, COMP-1 to COMP-6 and COMP-11 to COMP-13: at least two instances"]
  api --> db[("COMP-15 Managed relational store with failover")]
  api --> kms[("COMP-16 Secret and key management")]
  api --> gw["COMP-10 Action gateway: at least two instances"]
  workers["COMP-7, COMP-8, COMP-9 Worker pool"] --> db
  workers --> gw
  workers --> mg["COMP-14 Model gateway"]
  api --> mg
  gw --> kms
  telemetry["Telemetry pipeline"] --- api
  telemetry --- workers
  telemetry --- gw
  backups[("Backup storage")] --- db
```

## Environments

Development, staging and production, all built from the same configuration as code. Staging holds synthetic data and runs the adversarial set, the seeded-credential scan and the two-account isolation tests before every release (NFR-7, NFR-8, NFR-20). Secrets are per environment and never in source.

## Capacity model

Planning arithmetic from the planned scale (A-14); the burst figure is a design planning figure that CR-7 asks the definition to confirm.

- Average start rate is the daily scheduled volume divided by the seconds in a day, about one start per second.
- Users schedule at round times. Planning for a tenth of the day's runs in one minute gives roughly 170 starts per second at the peak.
- A run mostly waits for the reasoning service, so concurrent runs at the peak equal peak start rate times average run duration. A non-blocking runtime lets one worker hold many runs; the number of workers follows from the per-worker concurrency measured in the load test (NFR-18).
- The binding limit is likely the reasoning provider's request and token limits. The model gateway queues by priority, spreads load across account and applies backpressure.
- Workers scale on claim lag, the time between due time and claim, because that is what NFR-3 measures.

## Availability and recovery

- Stateless components run as at least two instances across fault domains; the store fails over automatically (NFR-4).
- The Next.js application runs as a long-running Node server, not a request-limited serverless platform, so live-update streams stay open. The reverse proxy must not buffer or cut them (AD-16, AD-9).
- The action gateway fails closed: without the vault it runs nothing.
- If the reasoning service is down, creation and chat say so and runs retry then fail with service_error (FR-52).
- Backups are continuous with point-in-time restore, and restores are tested on a schedule. Recovery objectives are not defined in the definition and are requested by CR-6.
- Backup retention is shorter than the deletion deadline (P-6) (AD-13).

## Observability

Structured logs carry correlation ids (account, run, request) and never content or credentials. Log retention follows the run history retention (P-5).

| Signal                                  | Measures                                                | Serves        | Alert when                        |
| --------------------------------------- | ------------------------------------------------------- | ------------- | --------------------------------- |
| Claim lag                               | Time from due time to run start                         | NFR-3, FR-72  | The punctuality target is at risk |
| Reconciliation gap                      | Due schedules without a run or recorded skip            | NFR-5         | Any gap                           |
| Non-terminal run age                    | Runs past the limit without a terminal state            | NFR-6         | Any run                           |
| Canary scan                             | Seeded credentials found in events, results, chat, logs | NFR-7         | Any occurrence                    |
| Isolation tests                         | Cross-account access in the release pipeline            | NFR-8         | Any failure                       |
| Dashboard read latency                  | Time to serve the summary                               | NFR-1         | Target at risk                    |
| Draft latency                           | Time to first question or draft                         | NFR-2         | Target at risk                    |
| Availability probes                     | Sign-in, dashboard and run start from outside           | NFR-4         | Target at risk                    |
| Cost per completed run                  | Model usage plus compute and storage share              | NFR-16, P-15  | Average approaches the ceiling    |
| Purge lag                               | Expired data still present                              | NFR-17        | Past the purge delay (P-14)       |
| Failures by reason code and queue depth | Operator service view                                   | FR-72, NFR-15 | Unusual change                    |
| Refused actions                         | Attempts outside the permission snapshot                | NFR-20, BR-3  | Unusual rise                      |

## Audit trail

An append-only record of operator actions, written in the same transaction as the action (FR-75, CR-2).

## Cost model

Cost per completed run is model usage plus an infrastructure share. Action calls to apps are normally free to the platform. Model usage dominates, so the model gateway meters every call per run (CR-3), applies per-run step and token budgets (CR-10) and picks the model per step type. The ceiling is P-15; the budget values derive from it with headroom and stay configuration.

## Releases

Rolling releases with backward-compatible data changes in two phases (add, then remove), so old and new versions run together. Workers drain: they stop claiming, finish or hand back runs through their leases. Release 2 browsing ships behind a feature switch.

Reviewed against: 7c46060
