## Inputs

What planning takes from the earlier stages. They are read-only; anything this plan finds wrong becomes a change request for the stage that owns it.

### Capacity and working unit

One engineer working with AI. The size unit is the working session: what one implementer can build, review and verify in one sitting from a slice's references alone. Spikes and increments are time-boxed in sessions (PD-1, PD-2).

### Decisions the design left open at planning

| Decision                                                             | Resolved by                                                              | Refs          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------- |
| Sign-in library and its session handling                             | SP-7                                                                     | AD-14, A-17   |
| Server observability library                                         | SL-4                                                                     | AD-15         |
| Accessibility test engine                                            | SL-37                                                                    | AD-20, NFR-12 |
| PostgreSQL major to pin                                              | SL-1: the latest stable when the skeleton starts                         | AD-3          |
| Provider, region, CI/CD and infrastructure as code                   | SP-11, then SL-2                                                         | AD-15         |
| Model provider for the reasoning service                             | SP-6 and SL-43                                                           | AD-11, D-25   |
| Per-run step and token budgets, idempotency window, session lifetime | Configuration defaults set in SL-8, SL-5, SL-10; real values after SP-10 | AD-11, AD-14  |

### Earlier change requests

"Blocks" says what cannot be finished until the request is answered. Building the rest is not held up.

| Request                                                                     | Ref   | Blocks                          |
| --------------------------------------------------------------------------- | ----- | ------------------------------- |
| Notifications have no entity in the definition                              | CR-1  | SL-22 acceptance                |
| Operator identity and audit trail have no entity                            | CR-2  | SL-28                           |
| Per-run model usage and cost has no place to record                         | CR-3  | SL-8 acceptance                 |
| Retrying after a transient failure can repeat a side effect                 | CR-4  | SL-19 acceptance                |
| Accessibility, learnability and device quality are carried by the interface | CR-5  | none                            |
| No recovery objectives exist                                                | CR-6  | SL-36 acceptance                |
| Schedules cluster at round times; the burst figure needs confirming         | CR-7  | SL-33 acceptance                |
| Data protection obligations decide providers and regions                    | CR-8  | SL-43                           |
| A permitted write action can carry data out after an injection              | CR-9  | SL-44 as a release risk         |
| No limits on steps, tokens, result size, event count or message size        | CR-10 | SL-8 values                     |
| Session lifetime and idle policy                                            | CR-11 | none; configuration             |
| Client technology approach (answered by AD-16 and AD-17)                    | CR-12 | none                            |
| Generation progress and cancel are missing from the contract                | CR-13 | SL-10 acceptance for progress   |
| Due times cannot be computed without saving                                 | CR-14 | SL-15 acceptance for the editor |
| Skips, refusals and sign-in failures have no stable causes                  | CR-15 | SL-16 and SL-11 messages        |
| Unread rules for notifications across tabs                                  | CR-16 | SL-22 acceptance                |
| Brand brief                                                                 | CR-17 | visual identity only            |
| Display size limits for results                                             | CR-18 | SL-13 acceptance                |
| Help requirement                                                            | CR-19 | none                            |

### Reference for interface slices

The surfaces, patterns and content of the experience design are the provisional reference for interface slices, so slices cite it for content and states, and no slice waits for it.

## Order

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

### Increments

| Increment                    | Purpose                                                  | Slices in order                                                                                  | Spikes                        | Exit criteria                                                                                                                                                                                         |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Skeleton and foundations   | Prove the architecture end to end and the pipeline       | SL-1, SL-3, SL-4, SL-2                                                                           | SP-3, SP-1, SP-2, SP-4, SP-11 | A no-op run crosses every unit and shows live in the browser on staging; isolation tests exist and fail when a policy is removed; telemetry is in place                                               |
| 2 Core path                  | A user can create an agent and run it by hand            | SL-5, SL-9, SL-6, SL-7, SL-8, SL-10, SL-11, SL-12, SL-13, SL-14, SL-47, SL-49                    | SP-7, SP-5, SP-6, SP-10       | On staging a visitor tries the demo, creates an agent from a template or a prompt on the sample workspace, saves, runs it, watches events live and reads the result; the owner connects GitHub        |
| 3 Unattended runs            | Agents run without the user present and the user is told | SL-15, SL-16, SL-17, SL-18, SL-19, SL-20, SL-21, SL-22, SL-23, SL-24                             | SP-9, SP-8                    | A scheduled agent runs unattended; failures and lost connections notify; the dashboard shows results; chat answers read-only                                                                          |
| 4 Control and operations     | Limits, operators and data lifecycle                     | SL-25, SL-26, SL-27, SL-28, SL-29, SL-48                                                         | none                          | Quotas enforced, accounts suspended and deleted completely, operators work without seeing content, expired data purged                                                                                |
| 5 Hardening and verification | Evidence for every quality target                        | SL-52, SL-53, SL-41, SL-30, SL-31, SL-32, SL-33, SL-34, SL-35, SL-36, SL-37, SL-38, SL-39, SL-40 | none                          | Every suite in the [verification plan](plan.md#verification-plan) section has run with a recorded result; load and burst pass; accessibility shows zero failures; the learnability result is reported |
| 6 Release readiness          | Ready to expose to users                                 | SL-50, SL-42, SL-43, SL-44                                                                       | none                          | Go or no-go recorded with evidence and accepted risks                                                                                                                                                 |
| 7 Release 2                  | Browsing and the Google and Outlook adapters             | SL-45, SL-51, SL-46                                                                              | none                          | Browsing behind its switch; suites extended and green                                                                                                                                                 |

### Critical path

The longest chain of blockers is SL-1, SL-3, SL-5, SL-9, SL-11, SL-12, SL-18, SL-26, SL-28, SL-37, SL-39, SL-44. A delay on any of them delays release 1.

### Order flexibility

With one implementer and one slice in progress (PD-3), "parallel" means only that the order is free. After SL-1, SL-2, SL-3 and SL-4 can go in any order that respects the blockers, and spikes run between slices. Verification slices SL-30 to SL-32 are finished in increment 5, but their first cases are written with the slices they test: two-account tests in SL-3, adversarial cases in SL-7.

### Why this order

- Isolation and credential handling are the top quality drivers, so SL-3, SL-6 and SL-7 come before most features.
- The claim mechanism, the live streams and the gateway are the least proven choices, so SP-1, SP-2 and SP-5 come first.
- Unattended runs are the promise of the product, so they follow the core path and before anything that only wraps them.
- Hardening comes last, but each slice already carries its own tests, so it adds suites and measurement rather than first tests.

## Spikes

Unknowns the design depends on, proved before the slices that rely on them. Each spike is throwaway work that ends with evidence and a decision. Time boxes are in working sessions (PD-2).

### SP-1 Claim burst

Question: Can store-backed claims create runs, count quota and advance schedules atomically at the planned start rate, with the claim lag inside the punctuality target?
De-risks: AD-4, NFR-3, A-14, CR-7.
Time box: two sessions.
Closes when: measured claim lag at a synthetic round-time burst, with batch size and fairness settings that work.
If no: move the queue behind its interface to a broker, recorded as a new design decision.

### SP-2 Live streams through the proxy

Question: Do event streams from the Next.js server stay open, resume from a cursor and reach the browser unbuffered through the planned reverse proxy, with many open views?
De-risks: AD-9, AD-16, NFR-12.
Time box: one session.
Closes when: a stream survives a proxy, a dropped connection resumes from the last event, and the count of open views the server holds is measured.
If no: change the proxy settings, or fall back to polling for the run view and record it.

### SP-3 Isolation in the data layer

Question: Do row-level policies keyed to a per-transaction account context work with the ORM and connection pooling, and can two-account tests be generated from the route table?
De-risks: AD-2, AD-18, NFR-8, TH-3.
Time box: two sessions.
Closes when: a policy blocks cross-account reads and writes through the pooled connection, and a generated test fails when a policy is removed.
If no: scope every access through an explicit per-request connection and record the cost.

### SP-4 Partitions and purge

Question: Can time-partitioned tables be created, migrated and dropped through the ORM's migration toolchain, with the purge running on schedule?
De-risks: AD-12, AD-18, NFR-17.
Time box: one session.
Closes when: partitions are created by migration, an expired one is dropped, and the data stays consistent.
If no: manage partitions by a separate migration step outside the ORM.

### SP-5 Gateway enforcement and the connector contract

Question: Does a run token bound to run, account and configuration version, checked against a permission snapshot, hold with one real app adapter, including journaling of intent and outcome?
De-risks: AD-5, AD-6, NFR-20, NFR-14.
Time box: two sessions.
Closes when: an out-of-snapshot action is refused and journaled, a cancelled run's token is refused, and the adapter passes the contract checks.
If no: rework the token or snapshot design before any adapter is built.

### SP-6 Model gateway with a candidate provider

Question: Can a candidate reasoning service produce drafts that validate against the draft structure, with timeouts handled as transient failures and budgets enforced?
De-risks: AD-11, NFR-19, NFR-16.
Time box: two sessions.
Closes when: a small reference prompt set produces valid drafts, a forced timeout is retried then reported, a budget stops a run, and the free key's daily request limit is recorded so the daily run cap (P-16) can be set.
If no: try another candidate; the gateway interface is unchanged.

### SP-7 Sign-in and sessions

Question: Does a candidate sign-in library meet the contract of the sign-in interface (external providers, authorization code flow with a proof key) and support server-side revocable sessions?
De-risks: AD-14, A-17, NFR-8.
Time box: one session.
Closes when: sign-in, sign-out and revocation by suspension work end to end and the library is chosen.
If no: choose another library or build the session layer by hand.

### SP-8 Write idempotency and unknown outcomes

Question: Which write actions of a real app support idempotency keys, and how does an adapter see an unknown outcome after a timeout?
De-risks: AD-7, TH-19, BR-23, CR-4.
Time box: one session.
Closes when: a table of the adapter's write actions marks each as idempotent or not, and a forced timeout is classified as unknown outcome.
If no: treat every write of that app as non-idempotent.

### SP-9 Schedule evaluation across timezones

Question: Does the scheduler compute due times correctly across timezones and daylight changes, including local times that do not exist or occur twice?
De-risks: COMP-7, NFR-5.
Time box: one session.
Closes when: a table-driven test covers the zones and changes that matter and passes.
If no: restrict the time zone database version and add rules for the failing cases.

### SP-10 Cost of a representative run

Question: What does a representative run cost against the ceiling, and which budgets keep it under?
De-risks: NFR-16, A-15.
Time box: one session.
Closes when: measured model usage per run for three representative agents, and starting budget values.
If no: change the model choice per step type; if still above, raise it as a product matter.

### SP-12 Job queue library

Status: closed

Question: Can pg-boss replace the claim loop, leases, watchdog and scheduler for runs that take minutes, per-account time zones and row-level security?
Result: pg-boss 12.40 on PostgreSQL 17 proved a heartbeat for long jobs, retry with backoff then dead letter, one job per singleton key while it is live, cron with a time zone, and no job taken twice by two workers. Once schedules and the missed-run window do not map to its cron. Outcome: AD-22.

### SP-13 Sign-in library

Status: closed

Question: Can Better Auth replace the product's sessions and provider sign-in while keeping hashed tokens, the idle and absolute caps, suspension at once and the operator session?
Result: Better Auth 1.7.29 stores session tokens in plain text and has no absolute cap; a cap needs custom guards whose refresh path could not be confirmed. Outcome: AD-23.

### SP-11 Provider evaluation

Status: open

Question: Which deployment provider meets the capabilities and criteria of the design: managed store with failover and point-in-time restore, secret and key management, long-running compute, data residency, model availability, cost?
De-risks: AD-15, NFR-4.
Time box: two sessions.
Closes when: at least two providers are compared against the criteria and one is chosen, with the data protection answer (CR-8) in hand.
If no: widen the candidates or self-run the missing capability.

#### SP-11 result

Constraints of the owner: 0 USD a month, free tiers only, no account created for the comparison. The candidate list is not final; the choice stays open. The deployment must host the web application, the long-running worker and gateway, and PostgreSQL. All pages were read on 2026-11-28; terms change, so each is read again before the choice is acted on. The managed-store criteria of AD-15 (failover, point-in-time restore) exist on no free plan and are waived for release 1, which holds sample data and the owner's own connections.

| Provider                                                   | Compute for a long-running process                                                                                                                                   | PostgreSQL                                                                                                                                                                     | Card                                                           | Fit                                                                           |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Render ([free instances][render])                          | Free web services only: spin down after 15 minutes without inbound traffic; 750 free instance hours a month per workspace; no background workers; no persistent disk | Free database expires after 30 days, then is deleted after a 14-day grace period                                                                                               | Required, including for free instances                         | Compute only: one always-on service fits the hours, three do not              |
| Supabase ([pricing][supabase])                             | None                                                                                                                                                                 | 500 MB per project; free projects pause after 1 week of inactivity; two active projects                                                                                        | Not stated on the page                                         | Database only                                                                 |
| Neon ([pricing][neon])                                     | None                                                                                                                                                                 | 1 GB per project; 100 compute-unit hours a month per project; compute suspends after 5 minutes of inactivity and stays suspended after the hours run out until the next period | "no credit card required"                                      | Database only; a polling worker uses the hours in about 17 days at 0.25 units |
| Railway ([plans][railway])                                 | Free plan: 1 USD of usage a month, 0.5 GB and 1 vCPU per service; trial: one-time 5 USD                                                                              | Draws on the same credit                                                                                                                                                       | Free plan: no card                                             | 1 USD a month does not keep three services and a database running             |
| Fly.io ([pricing][fly])                                    | New accounts get 1 USD of credit without a card; organizations need a card on file for ongoing use                                                                   | Not free                                                                                                                                                                       | Required                                                       | Needs a card                                                                  |
| Koyeb ([pricing][koyeb], [FAQ][koyebfaq])                  | One free web service, 512 MB, 0.1 vCPU; no free worker                                                                                                               | One free database: 5 hours of active time, 1 GB                                                                                                                                | Required, with a 29 USD pre-authorization hold                 | Needs a card                                                                  |
| Northflank ([pricing][northflank])                         | Free sandbox: 2 services, 2 jobs, 1 database, always on                                                                                                              | One database addon                                                                                                                                                             | Required ("A valid payment method is required")                | Technically the closest fit; needs a card                                     |
| Oracle Cloud Always Free ([resources][oci], [FAQ][ocifaq]) | Always Free virtual machines; idle ones may be reclaimed (95th percentile CPU below 20% over 7 days)                                                                 | Self-run on the machine                                                                                                                                                        | Required for sign-up verification; no prepaid or virtual cards | Technically the strongest fit; needs a card                                   |
| Hugging Face Spaces ([overview][hf])                       | Docker Spaces need a paid plan to create; free hardware sleeps when unused                                                                                           | None                                                                                                                                                                           | Paid plan                                                      | Excluded                                                                      |

[render]: https://render.com/docs/free
[supabase]: https://supabase.com/pricing
[neon]: https://neon.com/pricing
[railway]: https://docs.railway.com/reference/pricing/plans
[fly]: https://docs.fly.io/about/pricing
[koyeb]: https://www.koyeb.com/pricing
[koyebfaq]: https://www.koyeb.com/docs/faqs/pricing
[northflank]: https://northflank.com/pricing
[oci]: https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm
[ocifaq]: https://www.oracle.com/cloud/free/faq/
[hf]: https://huggingface.co/docs/hub/spaces-overview

##### Finding

No provider offers, at 0 USD, three always-on services and a database together. Without a card, the only option is a free compute provider plus a separate free database provider, and it needs a design concession; Render requires a card, so that route is open only if the owner accepts a card on file.

**Combination A: Render for compute, Supabase for the database.**

- The three processes (web application, worker, gateway) run in one container as one free web service. They stay separate processes with their own identities, so the credential boundary of AD-5 holds at process level but not at container level. One always-on service uses 720 of the 750 monthly hours, and an outside uptime check on the health endpoint keeps it from spinning down.
- PostgreSQL is a Supabase free project. The worker's polling is database activity, so the project should not pause; this is the first thing to measure.
- Secrets come from the provider's environment variables, and the vault stores sealed credentials in the database, because Render free has no persistent disk (the development vault keeps files). The provider adapter of `src/lib/secrets` is therefore an environment-key vault over database storage.
- Costs: no failover, no point-in-time restore, one instance, restarts at any time, a cold start of about a minute after any spin-down, 500 MB of data. The punctuality target of the scheduler (NFR-3) is not met while the service is down; the run cap and the sample data keep the damage small.
- Data residency (CR-8) depends on the regions each provider offers and was not verified.

**Combination B: Render compute and Neon database.** The same shape, but the polling worker would use the 100 compute-unit hours in about 17 days and the database would suspend. It works only if the worker polls rarely, which breaks scheduled runs.

**Combination C: Oracle Always Free.** Always-on compute with room for the three processes and a self-run PostgreSQL, so the architecture stays as designed. It needs a card for verification (not charged unless the account is upgraded), Choosing it needs the owner to accept a verification-only card.

**Combination D: Northflank free sandbox.** Always-on services and a database in one place, but a card is required, as at Render.

##### What this does not prove

The spike read published terms only; no account was created. To confirm on the chosen provider before the staging environment is built: the worker's polling keeps a Supabase free project awake; an outside check keeps a Render free service up within the monthly hours; the three processes fit in 512 MB; the regions meet CR-8.

##### Recommendation

No provider is recommended yet. Combination A needs a card on file at Render and the single-container concession (AD-1 and AD-5 hold at process level). Combination C keeps the architecture unchanged and is the stronger technical fit, with a verification-only card. The candidate list is not final; the choice is the owner's and is deferred to the checkpoint before the load test (CP-39).

## Release plan

### Releases

| Release   | Increments | Contains                                                                                                                                                                                                                                                                                    |
| --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Release 1 | 1 to 6     | Everything in capabilities marked release 1: account, creation, management, connections, scheduling, runs, results, chat, dashboard, usage limits, operations, the sample workspace with demo accounts, four templates, the privacy notice and terms, adapters for GitHub, Slack and Notion |
| Release 2 | 7          | Browsing for agents behind a feature switch; the Gmail, Google Calendar, Google Docs, Outlook and Reddit adapters behind Google's verification                                                                                                                                              |

### Exposure and rollback

- Each increment is deployed to staging first. Production exposure after the release review (SL-44) is the demonstration: visitors use demo accounts on the sample workspace, and only the owner's account connects real apps (D-33, D-34). Opening to real users waits for per-action approval (D-19). A global daily run cap (P-16) stops runs before the free model allowance is spent.
- Releases are rolling, with data changes in two steps so the previous version keeps working. Rolling back means redeploying the previous version.
- Workers drain before a release so their leases hand back cleanly.
- Browsing ships behind a switch, off until its suites are green (SL-46).

### Readiness work

| Item                                                                     | Slice | Evidence                                              |
| ------------------------------------------------------------------------ | ----- | ----------------------------------------------------- |
| Runbooks and alerts for every signal                                     | SL-42 | Each alert has a runbook entry; a tabletop run        |
| Backup, restore and failover drilled                                     | SL-36 | Recorded drills                                       |
| Provider, region and reasoning service confirmed against data protection | SL-43 | Review record                                         |
| Every quality target has its evidence                                    | SL-44 | Release review record                                 |
| Support path                                                             | SL-42 | Named contact and a way for users to reach it (CR-19) |
| Accepted risks                                                           | SL-44 | Includes the exfiltration risk of CR-9                |

## Verification plan

When each quality target and each dedicated suite first runs, and what passes. Targets are in the [quality](../definition/requirements.md#quality) section of the definition; this plan cites them and does not repeat numbers. Environments: local, staging (synthetic data) and, after release, production monitoring.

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

## Definition of done

### A slice is done when

- The acceptance written in the slice, and the acceptance of every requirement it cites, is demonstrated.
- Tests at the slice's verification layers pass in the pipeline.
- Every new route or data path appears in the two-account isolation suite, and every new path that handles a credential is covered by the credential scan.
- Data changes are backward compatible: add first, remove in a later slice.
- The slice's signals exist: reason codes, correlation ids, and the measures its quality targets need.
- Interface content and states follow the experience notes where the slice has an interface, and each of loading, empty, error and partial is handled.
- Anything wrong found in the definition, design or experience notes is raised as a change request, not fixed in place.
- The slice note records its status and the evidence.

### An increment is done when

- Every slice in it is done.
- Its exit criteria in the [order](plan.md#order) section are demonstrated on staging.
- The pipeline is green and the suites scheduled for it in the [verification plan](plan.md#verification-plan) section have run.
- Open change requests that block later slices are recorded in the [inputs](plan.md#inputs) section.

### Handling change

- A change request goes to the stage that owns the item. A slice that is blocked by one stays open and notes "confirmed with CR-n".
- A slice larger than its class is split before work continues, and the order is rechecked.
- A spike that fails is closed with its "if no" outcome, and the affected design decision is reopened as a change request for the design.
- Unfinished work at the end of a time box returns to planning; it is not extended (PD-2).

Reviewed against: 7c46060
