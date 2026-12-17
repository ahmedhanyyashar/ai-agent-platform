# Draft evaluation

**Development stack, fake reasoning service, not a measured figure for the real service.** The
run used a scripted AI SDK mock model that returns a fixed draft per prompt. The accepted share
below checks the harness; it is not the draft quality figure.

Run on 2026-12-10 and rerun on 2026-12-17 with the same figures, with `pnpm eval:drafts`. The pipeline runs the same command as the
`draft-evaluation` stage in `ops/pipeline/stages.json`.

## Target

85% or more of generated drafts need no structural edit, measured on a fixed set of 50
reference prompts.

## Method

- Prompts: `ops/evaluation/draft-prompts.json` (version 1). Each prompt names the catalog apps it
  needs, the apps the catalog lacks, and the schedule kind it states.
- Path: each prompt goes through `startSession` (clarify, draft, validation) against the scripted
  model, in a fresh test database.
- Rubric: `ops/evaluation/draft-rubric.ts`, tested in `ops/evaluation/draft-rubric.test.ts` with
  one good draft and one bad draft per rule. A draft is accepted when every required field is
  complete, the schedule is valid and of the stated kind, every skill names a catalog app and one
  of its actions, the skills cover exactly the apps the prompt needs, and the unsupported apps
  named are exactly those the catalog lacks.
- The scripted model commits four faults, for p07 (no skills), p19 (the unsupported calendar
  app left unnamed, which creation validation cannot repair), p33 (blank instructions) and p41
  (wrong schedule kind), so the rubric has something to reject; all four fail it.

## Result

46 of 50 prompts accepted (92%) against a target of 85%. The share per prompt is 1 or 0, as each
prompt ran once.

- p07: rejected, skills cover [], expected [notion].
- p33: rejected, no draft (blank instructions fail the creation schema, so the session ends
  failed).
- p41: rejected, schedule is manual, expected daily.
- p19: rejected, unsupported apps named [], expected [calendar].
- The other 46 prompts: accepted.

The full per-prompt table is printed by the command.

## Real service

Not run. It needs the provider and its key (`MODEL_PROVIDER`, `MODEL_NAME`, `MODEL_API_KEY`). The
rubric review of the real drafts is what settles the draft quality requirement.
