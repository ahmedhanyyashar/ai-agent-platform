# Agent runtime to action gateway (IF-7)

The worker asks the gateway for a run token when a run starts, so the runtime never holds key material (AD-21).

Operation: perform an action, with run token, app, action, arguments and an idempotency key. The gateway verifies the token (run, account, configuration version, expiry), checks the permission snapshot and the mode (run or chat read-only), calls the adapter, journals intent and outcome, and returns the result or a refusal that names the reason. A credential is never returned. Cancelled runs and expired tokens are refused.

Reviewed against: 7c46060
