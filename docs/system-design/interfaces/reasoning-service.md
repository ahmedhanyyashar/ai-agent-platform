# Reasoning service (IF-3)

The model gateway (COMP-14) is the one path to the reasoning service, which is any Vercel AI SDK language model chosen by configuration (`MODEL_PROVIDER`, `MODEL_NAME`, `MODEL_API_KEY`; with none of them the callers answer that the service is unavailable). The gateway exposes two operations, taking the purpose, account, optional run, budget, timeout and messages:

- generate: one model call that returns text, the actions the model requested and usage. The actions it may request are passed as AI SDK tools without executors; the runtime has the action gateway perform them. When the caller gives a Zod schema the model answers with an object of that schema, which the call validates, so an invalid object is never returned.
- stream: the answer of a chat message as a stream of text, written to the thread when it ends.

- Timeouts, the run's abort signal and unavailability are transient failures (FR-52).
- An answer that does not match the expected schema is retried within the budget, then reported as invalid.
- Known secrets are redacted from prompts; prompts carry the minimum content needed (TH-20).
- Usage is read from the AI SDK result and recorded for every call (CR-3).
- Providers are interchangeable by configuration (AD-11).

Reviewed against: 7c46060
