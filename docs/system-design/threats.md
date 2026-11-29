Threats are found by walking the data flow below against six categories: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege. The agent-specific pass follows the threats.

```mermaid
flowchart LR
  user(["User browser"]) -->|"TB-1"| edge["COMP-2 API edge"]
  edge --> mods["Modules COMP-3 to COMP-6, COMP-11 to COMP-13"]
  mods --> store[("COMP-15 Primary data store")]
  mods --> vault[("COMP-16 Secret vault")]
  orch["COMP-8 Run orchestrator"] --> rt["COMP-9 Agent runtime"]
  rt -->|"TB-3"| gw["COMP-10 Action gateway"]
  gw --> vault
  gw -->|"TB-2"| apps["ACT-4 Connected apps"]
  rt --> mg["COMP-14 Model gateway"]
  mg -->|"TB-2"| model["ACT-6 Reasoning service"]
  op(["Operator"]) -->|"TB-4"| edge
```

## Threats

Mitigation cites the component or decision that provides it. "Accepted" names the reason and the change request that carries the open decision.

| ID    | Element                   | Category               | Threat                                                                                     | Mitigation                                                                                                                                           | Refs                |
| ----- | ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| TH-1  | COMP-3, IF-1              | Spoofing               | A forged or replayed sign-in assertion signs an attacker in as another user.               | Verify state, nonce and proof key on every callback; one-time callbacks; sessions created only after verification (AD-14).                           | NFR-8               |
| TH-2  | COMP-2                    | Spoofing               | A stolen session is reused.                                                                | Server-side sessions bound to the client, revocable, protected against cross-site request forgery; suspension revokes at once (AD-14).               | BR-25, NFR-8        |
| TH-3  | COMP-2, COMP-15           | Tampering              | A user changes an identifier to reach another account's agent, run or result.              | Every read and write is scoped by account in the repository layer and again by row-level isolation in the store (AD-2); generated two-account tests. | BR-1, NFR-8         |
| TH-4  | COMP-2                    | Information disclosure | Shared caches, logs or read models mix accounts.                                           | Account id is part of every cache key and read-model key; logs carry ids, not content.                                                               | BR-1, NFR-8         |
| TH-5  | COMP-10, COMP-14, COMP-16 | Information disclosure | A credential appears in an event, result, chat message, log or prompt.                     | Credentials exist only in the vault and gateway memory; redaction at the event writer, model gateway and log pipeline; canary scan (AD-8).           | BR-19, NFR-7        |
| TH-6  | COMP-15, COMP-16          | Information disclosure | A stolen database or backup exposes data.                                                  | Encryption at rest with envelope keys held outside the store (AD-8); backups age out before the deletion deadline (AD-13).                           | NFR-7, BR-24        |
| TH-7  | COMP-8, COMP-15           | Tampering              | A finished run, its events or result is altered.                                           | No update path; append-only event table; store permissions deny updates (AD-12).                                                                     | BR-9, FR-50         |
| TH-8  | COMP-13                   | Repudiation            | An operator denies a suspension or lookup.                                                 | Append-only audit trail written in the same transaction as the action; operators cannot edit it.                                                     | FR-75, ACT-3        |
| TH-9  | COMP-13                   | Elevation of privilege | An operator reads result or chat content.                                                  | Operator views are built from metadata-only structures; no operator role has read access to content tables.                                          | BR-28, FR-73        |
| TH-10 | COMP-10, COMP-9           | Elevation of privilege | Instructions planted in app content or a website make the agent act beyond its intent.     | The gateway checks every action against the permission snapshot of the run, regardless of model output; untrusted content is passed as data (AD-6).  | NFR-20, BR-3        |
| TH-11 | COMP-6, COMP-10           | Elevation of privilege | Permissions broader than the skills need enlarge the damage.                               | Permissions derived from skills; read and write actions separated per app (AD-6).                                                                    | BR-26, NFR-10       |
| TH-12 | COMP-10                   | Information disclosure | After an injection, a permitted write action sends data to an attacker-chosen destination. | Accepted: a permitted action cannot be told apart from a misdirected one without product rules. Carried by CR-9.                                     | NFR-20, A-5         |
| TH-13 | COMP-9, COMP-10           | Spoofing               | One account's runtime calls the gateway as another account's run.                          | Per-run token bound to run, account and configuration version, short-lived, limited to the gateway (AD-6).                                           | NFR-8, BR-2         |
| TH-14 | COMP-2, COMP-14           | Denial of service      | An account floods creation sessions or chat and burns model budget.                        | Rate limits at the edge; per-account model budgets in the gateway; quotas.                                                                           | NFR-16, BR-13       |
| TH-15 | COMP-7, COMP-8            | Denial of service      | Many runs fall due at a round time and starve others.                                      | Capacity planning for bursts, backpressure and fair claiming across accounts (AD-4).                                                                 | NFR-3, CR-7         |
| TH-16 | COMP-9, COMP-8            | Denial of service      | A looping or stuck run holds resources.                                                    | Run time limit, step and token budgets, watchdog on leases.                                                                                          | BR-8, P-1           |
| TH-17 | COMP-14, COMP-10          | Denial of service      | An outage or slowness of the reasoning service or an app cascades.                         | Timeouts, circuit breaking and the retry rules; failures recorded with reason codes.                                                                 | FR-52, BR-23        |
| TH-18 | COMP-7, COMP-15           | Tampering              | Two scheduler instances create duplicate runs.                                             | Uniqueness on schedule and due time; claim by skip-locked batches (AD-4).                                                                            | NFR-5               |
| TH-19 | COMP-9, COMP-10           | Tampering              | A retried run repeats a side effect.                                                       | Steps retried only when safe to repeat; unknown outcomes are not repeated (AD-7).                                                                    | BR-23, CR-4         |
| TH-20 | COMP-14, IF-3             | Information disclosure | The reasoning service keeps or learns from user content.                                   | Minimized prompts; provider settings and contract terms required; region rules pending. Carried by CR-8.                                             | D-25, BR-19         |
| TH-21 | IF-4, COMP-9              | Tampering              | Hostile page content steers a browsing agent (release 2).                                  | Separate browsing sandbox without credentials, allow-lists, refusal of sign-in and purchase actions.                                                 | BR-21, FR-79, FR-81 |
| TH-22 | COMP-16, COMP-6           | Information disclosure | A compromised module reads other accounts' connection credentials.                         | Distinct identities for the connection module and the gateway; access audited; keys per connection (AD-8).                                           | BR-19, NFR-7        |
| TH-23 | COMP-1, COMP-12           | Tampering              | A result's content injects markup into the interface.                                      | Results are typed sections rendered as data and escaped (AD-9, AD-10).                                                                               | BR-22, FR-55        |
| TH-24 | COMP-4                    | Repudiation            | A user denies having authorized an agent's actions.                                        | Immutable configuration versions with author and time; each run records its version.                                                                 | BR-10, A-5          |
| TH-25 | COMP-7                    | Denial of service      | After an outage, missed runs flood the system on recovery.                                 | Missed runs are skipped, not made up (D-5); reconciliation reports instead of replaying.                                                             | BR-15, FR-37        |
| TH-26 | COMP-15                   | Information disclosure | Deleted data survives in backups or logs.                                                  | Backup retention shorter than the deletion deadline; log retention aligned to P-5 (AD-13).                                                           | BR-24, BR-20        |

## Agent-specific risk pass

Checked against the OWASP Top 10 for LLM Applications, 2025 edition. Names for risks other than prompt injection and excessive agency are from memory.

| Risk area                        | Applies                                                                          | Handled by                                    |
| -------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------- |
| Prompt injection                 | Yes                                                                              | TH-10, TH-12, TH-21                           |
| Excessive agency                 | Yes                                                                              | TH-11, TH-13                                  |
| Sensitive information disclosure | Yes                                                                              | TH-5, TH-20                                   |
| Improper output handling         | Yes                                                                              | TH-23                                         |
| Unbounded consumption            | Yes                                                                              | TH-14, TH-16                                  |
| System prompt leakage            | Yes; instructions are user-visible by design, so no secret may be placed in them | TH-5                                          |
| Supply chain                     | Yes, for connector adapters and libraries                                        | Version pinning and review of adapters (AD-1) |
| Data and model poisoning         | No: the platform trains nothing                                                  | n/a                                           |
| Vector and embedding weaknesses  | No: no retrieval store in release 1                                              | n/a                                           |
| Misinformation                   | Partly: result correctness is best effort                                        | A-6, NFR-21                                   |

Reviewed against: 7c46060
