Contracts for the interfaces listed in the [context](context.md) section. Decisions behind them are AD-9 (live updates), AD-10 (interface style and versioning), AD-11 (model gateway), AD-14 (sessions).

## Contract for IF-1 Sign-in with an identity provider

- Authorization code flow with a proof key, following current security guidance; state and nonce are verified on every callback (TH-1).
- The platform reads identity attributes and stores no password (A-17).
- If authentication fails or is cancelled, the user sees the reason (FR-5). If the provider is unavailable, sign-in says so and existing sessions are unaffected.
- Adding a provider is configuration, not code.

## Contract for IF-2 Connected app

One adapter per app, loaded only inside the action gateway and the connection module. An adapter declares:

- the catalog of actions, each marked read or write and with the permission it needs (FR-25, BR-26);
- the authorization flow and token refresh;
- whether each write supports an idempotency key (AD-7);
- how app failures map to reason codes and to transient or permanent;
- rate-limit handling that honors the app's retry hints.

Credentials go from the authorization callback straight into the vault. A revoked or expired grant sets the connection status, marks dependent agents and creates a notification (FR-28, BR-12). The connector test kit runs the same checks for every adapter (NFR-14).

## Contract for IF-3 Reasoning service

The model gateway (COMP-14) exposes one provider-neutral operation: generate, taking the purpose, account, optional run, budget, timeout, messages and the action definitions the model may request. It returns text, action requests and usage.

- Timeouts and unavailability are transient failures (FR-52).
- Output that does not parse is retried within the budget, then reported as invalid.
- Known secrets are redacted from prompts; prompts carry the minimum content needed (TH-20).
- Provider adapters are interchangeable (AD-11).

## Contract for IF-4 Website access

Release 2. Page fetches run only in the browsing sandbox, honor the agent's allow-list (FR-81), never submit sign-in or purchase forms (BR-21), record each visited address as an event (FR-78) and record unreachable pages (FR-80).

## Contract for IF-5 Web client to platform

Resource-oriented requests over encrypted connections, versioned by path prefix, with these resources:

| Resource                          | Operations                                                           | Notes                                        |
| --------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| Session and account               | Sign in, sign out, read, change timezone, request deletion           | Sessions are server-side (AD-14)             |
| Agents and configuration versions | List, read, save, pause, resume, delete; read versions               | Save creates a version (BR-10)               |
| Schedules                         | Set, clear, read next due                                            | Validation per BR-27                         |
| Creation sessions                 | Submit prompt, read next question, answer, read draft, save, discard | Step-by-step, one question at a time (BR-16) |
| Connections and catalog           | List apps, start authorization, disconnect                           | Authorization returns through IF-2           |
| Runs                              | Request, cancel, list with filters, read                             | Refusals name the failed condition (FR-84)   |
| Run events                        | Read after a cursor, stream                                          | Sequence number is the cursor (AD-9)         |
| Results                           | Read with a run                                                      | Typed sections                               |
| Chat                              | Read thread, send message                                            | Replies stream                               |
| Dashboard                         | Read summary, briefing, notifications                                | Served from read models (NFR-1)              |
| Plan and usage                    | Read                                                                 | Quota names and reset times (FR-68)          |

- **Errors.** Every failure carries a reason code a program can read and a message a person can read, plus details. Quota refusals include the quota, current use and reset time (FR-69, UX-15). Standard status classes are used; failures never reveal other accounts' data.
- **Repeats.** Operations that create things accept an idempotency key, so retries from a flaky connection do not duplicate (FR-41, FR-9).
- **Idempotency window.** Keys are remembered per account and operation for a limited window set by configuration; a repeat inside the window returns the first outcome.
- **Lists.** Cursor-based paging.
- **Rate limits.** Exceeding a limit returns a reply stating when to retry.

## Contract for IF-6 Operator console

A separate route space and role. Views show metadata and failure reasons only (BR-28). Suspension, reinstatement and app disabling require a reason and write an audit record in the same transaction (FR-74, FR-75, UX-16).

## Contract for IF-7 Agent runtime to action gateway

Operation: perform an action, with run token, app, action, arguments and an idempotency key. The gateway verifies the token (run, account, configuration version, expiry), checks the permission snapshot and the mode (run or chat read-only), calls the adapter, journals intent and outcome, and returns the result or a refusal that names the reason. A credential is never returned. Cancelled runs and expired tokens are refused.

## Contract for IF-8 Modules to model gateway

Operation: generate, as in IF-3, called by the creation module, chat module, dashboard module and agent runtime. The gateway enforces per-account and per-run budgets, writes a usage record per call (CR-3) and returns usage with every reply.
