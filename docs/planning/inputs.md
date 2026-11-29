What planning takes from the earlier stages. They are read-only; anything this plan finds wrong becomes a change request for the stage that owns it.

## Capacity and working unit

One engineer working with AI. The size unit is the working session: what one implementer can build, review and verify in one sitting from a slice's references alone. Spikes and increments are time-boxed in sessions (PD-1, PD-2).

## Decisions the design left open at planning

| Decision                                                             | Resolved by                                                              | Refs          |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------- |
| Sign-in library and its session handling                             | SP-7                                                                     | AD-14, A-17   |
| Server observability library                                         | SL-4                                                                     | AD-15         |
| Accessibility test engine                                            | SL-37                                                                    | AD-20, NFR-12 |
| PostgreSQL major to pin                                              | SL-1: the latest stable when the skeleton starts                         | AD-3          |
| Provider, region, CI/CD and infrastructure as code                   | SP-11, then SL-2                                                         | AD-15         |
| Model provider for the reasoning service                             | SP-6 and SL-43                                                           | AD-11, D-25   |
| Per-run step and token budgets, idempotency window, session lifetime | Configuration defaults set in SL-8, SL-5, SL-10; real values after SP-10 | AD-11, AD-14  |

## Earlier change requests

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

## Reference for interface slices

The surfaces, patterns and content of the experience design are the provisional reference for interface slices, so slices cite it for content and states, and no slice waits for it.

Reviewed against: 7c46060
