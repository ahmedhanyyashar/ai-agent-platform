Planning decisions in the MADR minimal form. All are proposed.

## PD-1 Size classes in working sessions

Status: proposed. Serves: NFR-14.

Context: Work must be cut so one implementer can build and verify it from its references alone.

Options: (1) story points; (2) hours or days; (3) two classes in working sessions, S and M, larger work split.

Outcome: option 3. S is one working session; M is two with a demonstrable midpoint. Nothing larger is planned.

Consequences: Good: no estimating theater, and slices stay small. Bad: a slice that turns out larger is split mid-way, which the done rules allow.

## PD-2 Time boxes in sessions, scope cut not time

Status: proposed. Serves: A-14, NFR-3.

Context: Spikes could grow without end.

Options: (1) no limit; (2) a time box in working sessions per spike and per increment, cutting scope or returning the work to planning at the end; (3) calendar cycles.

Outcome: option 2. Spikes are one or two sessions. Unfinished work is not extended.

Consequences: Good: risk is capped. Bad: a cut spike leaves a risk, which is then recorded as a change request for the design.

## PD-3 One slice in progress

Status: proposed. Serves: NFR-8.

Context: One engineer with AI; half-finished work is a source of isolation and credential mistakes.

Options: (1) several slices at once; (2) one slice at a time with spikes between slices.

Outcome: option 2.

Consequences: Good: each slice is finished and checked. Bad: less overlap; the critical path in the [order](plan.md#order) section is the schedule.

## PD-4 Walking skeleton first, spikes inside its environment

Status: proposed. Serves: NFR-4, NFR-6.

Context: The architecture has three deployable units and a store that must work together.

Options: (1) build features first and integrate later; (2) skeleton first, spikes run in the skeleton's environment.

Outcome: option 2.

Consequences: Good: the riskiest connections between units show first. Bad: the first slices deliver no user feature.

## PD-5 Risk first within the blockers

Status: proposed. Serves: NFR-7, NFR-8, NFR-20.

Context: Isolation, credential handling and permission enforcement decide whether the product can be trusted.

Options: (1) value first; (2) risk first within what the blockers allow.

Outcome: option 2, as laid out in the [order](plan.md#order) section.

Consequences: Good: the largest risks are met while change is cheap. Bad: visible features arrive later.

## PD-6 The slice notes are the backlog

Status: proposed. Serves: NFR-15.

Context: Work needs tracking and traceability to requirements.

Options: (1) an issue tracker from the start; (2) the slice notes with a status line, mirrored to a tracker when a second contributor joins; (3) both now.

Outcome: option 2.

Consequences: Good: one source of truth, checked by the spec checker. Bad: no board view until a tracker is added.

## PD-7 Provider selected by a spike before staging

Status: proposed. Serves: D-25, NFR-4.

Context: The design left the provider open, and data protection answers are pending.

Options: (1) choose now; (2) a spike compares at least two providers before the staging environment is built; local environments cover the time before.

Outcome: option 2 (SP-11).

Consequences: Good: the choice rests on evidence. Bad: staging waits for the spike.

## PD-8 Open design decisions resolve inside named spikes and slices

Status: proposed. Serves: A-18.

Context: Several libraries and values were left open at planning.

Options: (1) a separate decision step; (2) each resolved where it is first needed, as listed in the [inputs](plan.md#inputs) section.

Outcome: option 2.

Consequences: Good: decisions are made with evidence. Bad: the record of each is a slice note, and must be copied into the design if it changes it.

## PD-9 Interface reference is provisional

Status: proposed. Serves: UX-13, NFR-12.

Context: The experience design is provisional; building cannot wait for its revision.

Options: (1) wait for the rework; (2) use its surfaces, patterns and content as a working reference, and change them through change requests.

Outcome: option 2. Visual identity waits for the brand brief.

Consequences: Good: no blocking. Bad: some interface work may be redone.

## PD-10 Release 2 after release 1

Status: proposed. Serves: CAP-12.

Context: Browsing is the riskiest surface and not needed for the core value.

Options: (1) include in release 1; (2) release 2 behind a switch.

Outcome: option 2, as the definition's priority already says.

Consequences: Good: release 1 is smaller. Bad: browsing-dependent chores wait.

## PD-11 Changes go to the owning stage

Status: proposed. Serves: NFR-15.

Context: Building will find problems in earlier stages.

Options: (1) fix in place; (2) raise a change request for the owning stage and continue where not blocked.

Outcome: option 2.

Consequences: Good: earlier stages stay consistent and traceable. Bad: a blocking request pauses its slice until answered.

## Gate

Run 2026-11-13. A result without evidence reads "needs a read".

| Gate                                                                         | Result                                        | Evidence                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 References across folders                                                 | Pass                                          | Automated: 0 errors                                                                                                                                                                                                                                       |
| G2 Every requirement and quality target assigned to a slice                  | Pass                                          | Automated coverage: all 87 requirements and 21 quality targets are cited by at least one slice                                                                                                                                                            |
| G3 Every item traces to the definition                                       | Pass                                          | Automated: every slice, spike and decision cites a definition item                                                                                                                                                                                        |
| G4 Every slice vertical and demonstrable or verifiable                       | Needs a read                                  | All 46 slices carry outcome, delivers, blockers, acceptance, verification and size (counted). Whether each cuts through every layer it needs needs a reader                                                                                               |
| G5 Every slice within the size limit                                         | Pass                                          | 19 slices S, 27 slices M, none larger (counted)                                                                                                                                                                                                           |
| G6 Blockers acyclic and order respects them                                  | Pass for cycles, needs a read for the order   | Automated: no cycle among slices and spikes; every spike is depended on. The order in the [order](plan.md#order) section needs a read                                                                                                                     |
| G7 Every risk, assumption and open decision has a spike, slice or deferral   | Needs a read                                  | All 19 earlier change requests appear in the [inputs](plan.md#inputs) section with what each blocks (checked by script); open design decisions map to spikes and slices; whether the risks of the design are all covered needs a reader                   |
| G8 First increment is a walking skeleton through every unit and the pipeline | Needs a read                                  | SL-1 names all three applications, the store and the staging deployment                                                                                                                                                                                   |
| G9 Every quality target has a scheduled verification                         | Pass                                          | All 21 targets appear in the [verification plan](plan.md#verification-plan) section with a first slice (checked by script)                                                                                                                                |
| G10 Every increment has exit criteria                                        | Pass                                          | Seven increments, each with exit criteria in the [order](plan.md#order) section                                                                                                                                                                           |
| G11 Every open change request resolved, scheduled or deferred                | Pass for listing, needs a read for adequacy   | Each is listed with what it blocks; none is resolved by this stage                                                                                                                                                                                        |
| G12 No design, requirement or technology change                              | Pass                                          | No earlier-stage file was edited (checked by file times)                                                                                                                                                                                                  |
| G13 Consistency analysis                                                     | Done by the author, needs an independent read | Slice references checked by the tool; blockers checked for cycles; spikes checked for dependents; scenario probes (a spike fails, a decision arrives late) covered by the "if no" outcomes and the handling of change; size and order checked by counting |
| G14 No filler, no raw dumps                                                  | Needs a read                                  | Cannot be judged by the author                                                                                                                                                                                                                            |

### Limits

- Slice sizes are classes, not measurements. They will be corrected by the first slices built.
- The interface reference is provisional (PD-9) because the experience design is provisional.
- Six earlier change requests block the acceptance of specific slices (CR-1, CR-2, CR-3, CR-6, CR-7, CR-8); none blocks the skeleton or the core path.
