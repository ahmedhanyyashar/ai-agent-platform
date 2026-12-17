# Cost measurement

**Development stack, fake reasoning service, not a measured figure for the real service.** The
run used a scripted AI SDK mock model whose token usage is fixed per step type. The usage is
scripted, so the figure below checks the harness (metering, pricing, averaging); it is not the
cost figure.

Run on 2026-12-10 and rerun on 2026-12-17 with the same figures, with `pnpm eval:cost`. The pipeline runs the same command as the `run-cost`
stage in `ops/pipeline/stages.json`.

## Target

An average variable cost of 0.004 USD or less per completed run, the ceiling in
`parameters.costCeilingPerCompletedRunUsd`.

## Method

- Agents: `ops/evaluation/cost-agents.json` (version 2), six fixed agents with a scripted run
  each: answer only, one read, two reads in one step, two chained reads, a refused action, and a
  transient failure retried. The two step types the run loop uses, an action step (the model asks
  for actions) and an answer step, carry fixed usage: action 700 input and 60 output tokens,
  answer 1100 input and 220 output tokens.
- Models: each step type has its own model, as the run loop's per-step-type choice
  (`parameters.modelByStepType`) allows: `reference-small` for action steps and
  `reference-medium` for answer steps. Because the two differ, the action model makes one closing
  call that asks for no action before the answer model writes the answer, so every run carries
  one more action call (700 input and 60 output tokens at the small rate) than with one model.
- Path: each run goes through `executeClaimedRun` (runtime loop, model gateway, metering) in a
  fresh test database, with a scripted gateway standing in for the apps.
- Usage: read per run from the `model_usage` records the metering wrote
  (`usageOfRunByModel`), grouped by the model name each record carries, not from the script or
  the agent set.
- Price: `ops/evaluation/model-rates.json` (version 2), USD per million tokens per model name.
  Every group of records is priced at the rate of its own model (`priceByModel`); a record with no
  model name or no rate stops the run. The rates are stand-ins for a provider list price, not a
  real model's price.
- Average: all spend of the runs, failed runs included, divided by the completed runs
  (`ops/evaluation/cost.ts`). `ops/evaluation/cost.test.ts` tests the pricing and the averaging
  with known inputs, rejects negative and non-finite input, and holds a set whose average is above
  the ceiling.
- The command exits 1 when the average is above the ceiling.

## Result

Average 0.002718 USD per completed run over 14 completed runs (0.038050 USD in all), against a
ceiling of 0.004 USD. The earlier figure, 0.000818 USD, priced every step at one small model; the
answer step on the medium model is most of the difference.

| Agent             | Completed runs | Average per completed run (USD) |
| ----------------- | -------------- | ------------------------------- |
| a1-answer-only    | 3              | 0.002450                        |
| a2-one-read       | 3              | 0.002700                        |
| a3-parallel-reads | 2              | 0.002700                        |
| a4-chained-reads  | 2              | 0.002950                        |
| a5-refused-action | 2              | 0.002950                        |
| a6-retried-action | 2              | 0.002700                        |

## Real service

Not run. It needs a provider, a model name and a key (`MODEL_PROVIDER`, `MODEL_NAME`,
`MODEL_API_KEY`), and the rates of that model in `ops/evaluation/model-rates.json`. Until then
The cost requirement has no measured figure.
