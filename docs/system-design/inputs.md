Scope: how the product is built so that it meets the definition. The definition is read-only. What it would need changed is listed below as change requests for the stage that decides them.

## Constraints

- One engineer working with AI now, with module boundaries a team can own later (AD-1).
- The design names capabilities, not providers. Technology choices are criteria-based decisions (AD-15).
- The stack defaults apply (TypeScript, Next.js full-stack); the [technology](technology.md) section lists only what this project adds or decides (AD-16).
- Each technology is pinned at its latest stable major version when chosen, with source and date (see the [decisions](decisions.md) section).
- No business or product decision is taken here. Where the design depends on one, it cites the assumption.

## Dependence on assumptions

| Assumption                     | Ref  | The design relies on it for                                                                                                                    | If it changes                                                 |
| ------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Planned scale                  | A-14 | Worker pool sizing, partition sizing, the capacity model in the [deployment and operations](deployment.md) section                             | Capacity numbers change; structure holds                      |
| Cost ceiling per completed run | A-15 | Per-run model budgets and model choice per step                                                                                                | Budgets and model mix change                                  |
| Run history retention          | A-9  | Storage volume and the partition unit for events                                                                                               | Partition boundaries and storage change                       |
| Saving authorizes actions      | A-5  | No approval step inside the run path; the action gateway enforces skill permissions only                                                       | An approval gate is added at the gateway and in the interface |
| Browsing never signs in        | A-12 | Release 2 browsing sandbox holds no credentials, which answers D-26 for release 2: no authenticated browsing                                   | A credential path for browsing must be designed               |
| External identity only         | A-17 | The platform stores no passwords                                                                                                               | Credential management is added                                |
| One account is one person      | A-2  | Ownership equals account; there is no role model                                                                                               | Membership and roles enter the data model and the gateway     |
| Chat only reads                | A-13 | The gateway has a read-only mode for chat                                                                                                      | Write-capable chat needs approvals                            |
| Initial app catalog            | A-4  | Release 1 builds three real adapters (GitHub, Slack, Notion) and the simulated sample apps; the Google and Outlook adapters wait for release 2 | Effort changes                                                |
| Timing and size values         | A-18 | Configuration values only                                                                                                                      | Configuration changes                                         |
| Run time limit                 | A-8  | The watchdog                                                                                                                                   | Longer runs need checkpointing                                |
| Free plan quotas               | A-3  | A bound on abuse and on cost                                                                                                                   | Larger plans need fairness controls                           |
| Web only                       | A-16 | No native push channel                                                                                                                         | A notification channel is added                               |

## Change requests

| ID    | Needed change or decision                                                                                                                                                                                       | Stage that decides | Refs                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ---------------------------- |
| CR-1  | The definition has no entity for in-product notifications, although FR-28 and FR-66 require them. The design stores them in the dashboard module (COMP-12).                                                     | Definition         | FR-28, FR-66                 |
| CR-2  | No entity exists for the operator audit trail or for operator identity. The design adds both to the operations module (COMP-13).                                                                                | Definition         | FR-75, ACT-3, D-32           |
| CR-3  | There is no place to record model usage and cost per run, which NFR-16 and P-15 require to be measured. The design adds a usage record owned by the model gateway (COMP-14).                                    | Definition         | NFR-16, P-15, ENT-7          |
| CR-4  | BR-23 retries a run after a transient failure, but repeating a step that has side effects can duplicate them. The design retries only steps that are safe to repeat (AD-7). The rule's intent needs confirming. | Definition         | BR-23, FR-46, D-28           |
| CR-5  | The interface carries NFR-11, NFR-12 and NFR-13. System design provides only supporting behavior; their tactics belong to experience design.                                                                    | Experience design  | NFR-11, NFR-12, NFR-13       |
| CR-6  | No recovery objectives exist: how much data may be lost and how long a restore may take. The design proposes backup and restore behavior and needs targets.                                                     | Definition         | NFR-4, NFR-6                 |
| CR-7  | Users schedule at round times, so due runs cluster. NFR-3 holds only if capacity covers the cluster. The design plans for a burst and needs the planning figure confirmed.                                      | Definition         | NFR-3, A-14, P-1             |
| CR-8  | Data protection obligations decide which model providers and regions are allowed and what may appear in prompts.                                                                                                | Definition         | D-25, ACT-6, BR-20           |
| CR-9  | After an injection, a permitted write action can send data to an attacker-chosen destination. The design cannot prevent that generically; recipient controls or approval are product decisions.                 | Definition         | NFR-20, A-5, D-19            |
| CR-10 | The design applies per-run step and token budgets, but the definition states no limit on steps, tokens, result size, event count or message size.                                                               | Definition         | NFR-16, ENT-8, ENT-9, ENT-12 |
| CR-11 | Session lifetime and idle policy are set by D-30 (P-19, P-20). The design makes sessions server-side and revocable and takes values from the security policy.                                                   | Definition         | D-30, FR-4, BR-25            |

Reviewed against: 7c46060
