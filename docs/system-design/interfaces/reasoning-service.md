# Reasoning service (IF-3)

The model gateway (COMP-14) exposes one provider-neutral operation: generate, taking the purpose, account, optional run, budget, timeout, messages and the action definitions the model may request. It returns text, action requests and usage.

- Timeouts and unavailability are transient failures (FR-52).
- Output that does not parse is retried within the budget, then reported as invalid.
- Known secrets are redacted from prompts; prompts carry the minimum content needed (TH-20).
- Provider adapters are interchangeable (AD-11).
