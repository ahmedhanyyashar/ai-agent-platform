Unknowns the design depends on, proved before the slices that rely on them. Each spike is throwaway work that ends with evidence and a decision. Time boxes are in working sessions (PD-2).

## SP-1 Claim burst

Question: Can store-backed claims create runs, count quota and advance schedules atomically at the planned start rate, with the claim lag inside the punctuality target?
De-risks: AD-4, NFR-3, A-14, CR-7.
Time box: two sessions.
Closes when: measured claim lag at a synthetic round-time burst, with batch size and fairness settings that work.
If no: move the queue behind its interface to a broker, recorded as a new design decision.

## SP-2 Live streams through the proxy

Question: Do event streams from the Next.js server stay open, resume from a cursor and reach the browser unbuffered through the planned reverse proxy, with many open views?
De-risks: AD-9, AD-16, NFR-12.
Time box: one session.
Closes when: a stream survives a proxy, a dropped connection resumes from the last event, and the count of open views the server holds is measured.
If no: change the proxy settings, or fall back to polling for the run view and record it.

## SP-3 Isolation in the data layer

Question: Do row-level policies keyed to a per-transaction account context work with the ORM and connection pooling, and can two-account tests be generated from the route table?
De-risks: AD-2, AD-18, NFR-8, TH-3.
Time box: two sessions.
Closes when: a policy blocks cross-account reads and writes through the pooled connection, and a generated test fails when a policy is removed.
If no: scope every access through an explicit per-request connection and record the cost.

## SP-4 Partitions and purge

Question: Can time-partitioned tables be created, migrated and dropped through the ORM's migration toolchain, with the purge running on schedule?
De-risks: AD-12, AD-18, NFR-17.
Time box: one session.
Closes when: partitions are created by migration, an expired one is dropped, and the data stays consistent.
If no: manage partitions by a separate migration step outside the ORM.

## SP-5 Gateway enforcement and the connector contract

Question: Does a run token bound to run, account and configuration version, checked against a permission snapshot, hold with one real app adapter, including journaling of intent and outcome?
De-risks: AD-5, AD-6, NFR-20, NFR-14.
Time box: two sessions.
Closes when: an out-of-snapshot action is refused and journaled, a cancelled run's token is refused, and the adapter passes the contract checks.
If no: rework the token or snapshot design before any adapter is built.

## SP-6 Model gateway with a candidate provider

Question: Can a candidate reasoning service produce drafts that validate against the draft structure, with timeouts handled as transient failures and budgets enforced?
De-risks: AD-11, NFR-19, NFR-16.
Time box: two sessions.
Closes when: a small reference prompt set produces valid drafts, a forced timeout is retried then reported, a budget stops a run, and the free key's daily request limit is recorded so the daily run cap (P-16) can be set.
If no: try another candidate; the gateway interface is unchanged.

## SP-7 Sign-in and sessions

Question: Does a candidate sign-in library meet the contract of the sign-in interface (external providers, authorization code flow with a proof key) and support server-side revocable sessions?
De-risks: AD-14, A-17, NFR-8.
Time box: one session.
Closes when: sign-in, sign-out and revocation by suspension work end to end and the library is chosen.
If no: choose another library or build the session layer by hand.

## SP-8 Write idempotency and unknown outcomes

Question: Which write actions of a real app support idempotency keys, and how does an adapter see an unknown outcome after a timeout?
De-risks: AD-7, TH-19, BR-23, CR-4.
Time box: one session.
Closes when: a table of the adapter's write actions marks each as idempotent or not, and a forced timeout is classified as unknown outcome.
If no: treat every write of that app as non-idempotent.

## SP-9 Schedule evaluation across timezones

Question: Does the scheduler compute due times correctly across timezones and daylight changes, including local times that do not exist or occur twice?
De-risks: COMP-7, NFR-5.
Time box: one session.
Closes when: a table-driven test covers the zones and changes that matter and passes.
If no: restrict the time zone database version and add rules for the failing cases.

## SP-10 Cost of a representative run

Question: What does a representative run cost against the ceiling, and which budgets keep it under?
De-risks: NFR-16, A-15.
Time box: one session.
Closes when: measured model usage per run for three representative agents, and starting budget values.
If no: change the model choice per step type; if still above, raise it as a product matter.

## SP-11 Provider evaluation

Status: open

Question: Which deployment provider meets the capabilities and criteria of the design: managed store with failover and point-in-time restore, secret and key management, long-running compute, data residency, model availability, cost?
De-risks: AD-15, NFR-4.
Time box: two sessions.
Closes when: at least two providers are compared against the criteria and one is chosen, with the data protection answer (CR-8) in hand.
If no: widen the candidates or self-run the missing capability.

### SP-11 result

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

#### Finding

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

#### What this does not prove

The spike read published terms only; no account was created. To confirm on the chosen provider before the staging environment is built: the worker's polling keeps a Supabase free project awake; an outside check keeps a Render free service up within the monthly hours; the three processes fit in 512 MB; the regions meet CR-8.

#### Recommendation

No provider is recommended yet. Combination A needs a card on file at Render and the single-container concession (AD-1 and AD-5 hold at process level). Combination C keeps the architecture unchanged and is the stronger technical fit, with a verification-only card. The candidate list is not final; the choice is the owner's and is deferred to the checkpoint before the load test (CP-39).

Reviewed against: 7c46060
