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

Question: Which deployment provider meets the capabilities and criteria of the design: managed store with failover and point-in-time restore, secret and key management, long-running compute, data residency, model availability, cost?
De-risks: AD-15, NFR-4.
Time box: two sessions.
Closes when: at least two providers are compared against the criteria and one is chosen, with the data protection answer (CR-8) in hand.
If no: widen the candidates or self-run the missing capability.
