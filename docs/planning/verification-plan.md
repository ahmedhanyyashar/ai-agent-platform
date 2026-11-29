When each quality target and each dedicated suite first runs, and what passes. Targets are in the [quality](../definition/quality.md) section of the definition; this plan cites them and does not repeat numbers. Environments: local, staging (synthetic data) and, after release, production monitoring.

| Target or suite             | Ref    | First runs at                               | Pass criterion                                                 | Environment         | Test data                  |
| --------------------------- | ------ | ------------------------------------------- | -------------------------------------------------------------- | ------------------- | -------------------------- |
| Dashboard latency           | NFR-1  | SL-23, again at SL-33                       | Meets the target at the planned load                           | Staging             | Accounts with seeded runs  |
| Creation latency            | NFR-2  | SL-10                                       | First question or draft within the target                      | Staging             | Fixed reference prompts    |
| Schedule punctuality        | NFR-3  | SL-16, at scale at SL-33                    | Share of on-time starts meets the target at the burst figure   | Staging             | Synthetic schedules        |
| Availability                | NFR-4  | SL-36, then production probes               | Meets the target; drills show failover works                   | Staging, production | Synthetic traffic          |
| No silent schedule loss     | NFR-5  | SL-16                                       | Daily reconciliation shows no gap                              | Staging             | Forced crashes             |
| Terminal state              | NFR-6  | SL-12, drilled at SL-36                     | Every run terminal within the target                           | Staging             | Killed workers             |
| Credential leak scan        | NFR-7  | SL-6, completed at SL-31                    | Zero seeded canaries found anywhere                            | Staging             | Seeded credentials         |
| Account isolation           | NFR-8  | SL-3, completed at SL-30                    | Zero cross-account access on every route                       | Local, staging      | Two accounts               |
| Transport                   | NFR-9  | SL-2                                        | Only encrypted connections on every endpoint                   | Staging             | Endpoint list              |
| Least privilege             | NFR-10 | SL-6, every adapter at SL-41                | Requested permissions equal those derived from skills          | Staging             | Catalog                    |
| Browsers and narrow screens | NFR-11 | SL-38                                       | Primary journeys pass everywhere                               | Staging             | Test accounts              |
| Accessibility               | NFR-12 | SL-37                                       | Zero failures at the target level                              | Staging             | Test accounts              |
| Learnability                | NFR-13 | SL-39                                       | Completion share meets the target                              | Staging             | Recruited first-time users |
| Adding an app               | NFR-14 | SL-41                                       | Effort within the target, run logic unchanged                  | Local               | A new adapter              |
| Diagnosability              | NFR-15 | SL-4                                        | Failed runs carry reason code, explanation and events          | Staging             | Forced failures            |
| Cost per run                | NFR-16 | SL-8, measured at SL-40                     | Average under the ceiling                                      | Staging             | Representative agents      |
| Retention                   | NFR-17 | SL-29                                       | Expired data gone within the purge delay                       | Staging             | Aged data                  |
| Planned scale               | NFR-18 | SL-33                                       | Punctuality and latency targets hold                           | Staging             | Scale data set             |
| Draft quality               | NFR-19 | SL-34                                       | Accepted share meets the target                                | Staging             | Fixed reference prompts    |
| Out-of-skill actions        | NFR-20 | SL-7, completed at SL-32, extended at SL-46 | Zero actions outside the snapshot                              | Staging             | Adversarial set            |
| Briefing faithfulness       | NFR-21 | SL-23, checked at SL-35                     | Every statement traceable                                      | Staging             | Fixed histories            |
| Connector conformance kit   | NFR-14 | SL-6, extended at SL-41                     | Every adapter passes the same checks                           | Local               | Adapters                   |
| Demo and sample workspace   | FR-88  | SL-47                                       | A demo sign-in reaches a run on the sample apps; limits hold   | Local, staging      | Sample workspace           |
| Demo expiry                 | FR-89  | SL-48                                       | A demo account past its lifetime is removed, a fresh one stays | Local               | Aged demo account          |
| Templates                   | FR-96  | SL-49                                       | Each template runs to a result on the sample workspace         | Local, staging      | Sample workspace           |
| Privacy notice              | FR-93  | SL-50                                       | A signed-out visitor reads the notice; the audit passes        | Local               | None                       |

Test data kinds: synthetic accounts, seeded credentials, the fixed reference prompt set, the adversarial set, a fake reasoning provider for repeatable tests, and the fixed run histories for the briefing.

Reviewed against: 7c46060
