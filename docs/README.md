Every project document and when to read it. Items are identified by ID (`OBJ`, `A`, `ACT`, `ENT`, `CAP`, `FR`, `J`, `BR`, `P`, `NFR`, `UX`, `Q`, `D`, `CR`, `IF`, `QS`, `COMP`, `TH`, `AD`, `SRF`, `PAT`, `DS`, `ED`, `SP`, `SL`, `PD`, `MOD`, `CP`); an ID is defined in one document and only referenced elsewhere.

## Discovery

| Document                    | Read it when                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [brief](discovery/brief.md) | You need the problem, the target users, the objectives (`OBJ`), the assumptions (`A`), the scope or the constraints |

## Definition

| Document                                          | Read it when                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [glossary](definition/glossary.md)                | You name anything in code, documents or the interface                                     |
| [actors](definition/actors.md)                    | You need to know who or what uses or is called by the product (`ACT`)                     |
| [journeys](definition/journeys.md)                | You need the flow of one actor goal and its failure exits (`J`)                           |
| [domain-model](definition/domain-model.md)        | You touch an entity, a relationship or an invariant (`ENT`)                               |
| [capabilities](definition/capabilities/README.md) | You build or test a behaviour: capabilities and their requirements (`CAP`, `FR`)          |
| [business-rules](definition/business-rules.md)    | You need a policy or a parameter value (`BR`, `P`)                                        |
| [lifecycles](definition/lifecycles.md)            | You change the states of an agent, run, connection, schedule, creation session or account |
| [quality](definition/quality.md)                  | You need a quality target and its measure (`NFR`)                                         |
| [interaction](definition/interaction.md)          | You need a rule that holds across the interface (`UX`)                                    |
| [open-questions](definition/open-questions.md)    | You look for what is unresolved and who resolves it (`Q`)                                 |
| [decisions](definition/decisions.md)              | You need a definition decision and its reason (`D`), or the definition's gate result      |

## System design

| Document                                            | Read it when                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [inputs](system-design/inputs.md)                   | You need the design's constraints, what each assumption changes, or change requests (`CR`) |
| [context](system-design/context.md)                 | You touch an external system or a trust boundary (`IF`)                                    |
| [quality-drivers](system-design/quality-drivers.md) | You need the scenario and tactic behind a quality target (`QS`)                            |
| [architecture](system-design/architecture.md)       | You add or move a component, or a dependency between parts (`COMP`)                        |
| [data](system-design/data.md)                       | You change storage, isolation, retention or deletion                                       |
| [runtime](system-design/runtime.md)                 | You change scheduling, claims, retries, permissions or failure handling                    |
| [interfaces](system-design/interfaces/README.md)    | You change an interface contract                                                           |
| [threats](system-design/threats.md)                 | You assess a security or agent risk (`TH`)                                                 |
| [deployment](system-design/deployment.md)           | You need topology, capacity, recovery, observability or cost                               |
| [technology](system-design/technology.md)           | You choose or change a technology                                                          |
| [decisions](system-design/decisions.md)             | You need a design decision and how to reverse it (`AD`), or the design's gate result       |

## Experience design

| Document                                              | Read it when                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| [inputs](experience-design/inputs.md)                 | You need the constraints and change requests of the experience design          |
| [surfaces](experience-design/surfaces.md)             | You add a surface or change the navigation (`SRF`)                             |
| [flows](experience-design/flows.md)                   | You build or test the path through a journey                                   |
| [patterns](experience-design/patterns.md)             | You build a recurring interaction (`PAT`)                                      |
| [screens](experience-design/screens/README.md)        | You build a screen: content, states, data, narrow layout                       |
| [content](experience-design/content.md)               | You write a label, a status or a message                                       |
| [accessibility](experience-design/accessibility.md)   | You check keyboard, assistive technology, zoom or narrow-screen behaviour      |
| [design-system](experience-design/design-system.md)   | You use or add a token or component (`DS`)                                     |
| [usability-plan](experience-design/usability-plan.md) | You plan or run a usability or accessibility check                             |
| [decisions](experience-design/decisions.md)           | You need an experience decision (`ED`), or the experience design's gate result |

## Planning

| Document                                             | Read it when                                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [inputs](planning/inputs.md)                         | You need capacity, decisions left open at planning, or earlier change requests and what they block |
| [spikes](planning/spikes.md)                         | You rely on an unknown that a spike settles (`SP`)                                                 |
| [slices](planning/slices.md)                         | You start a slice: outcome, blockers, acceptance, verification (`SL`)                              |
| [order](planning/order.md)                           | You need the increments, the exit criteria or the critical path                                    |
| [verification-plan](planning/verification-plan.md)   | You need when each quality target and suite first runs                                             |
| [definition-of-done](planning/definition-of-done.md) | You close a slice or an increment                                                                  |
| [release-plan](planning/release-plan.md)             | You need releases, exposure, rollback or readiness work                                            |
| [decisions](planning/decisions.md)                   | You need a planning rule (`PD`), or the plan's gate result                                         |

## Build

| Document                              | Read it when                                                                     |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| [conventions](build/conventions.md)   | You run a command, name a file, test or commit, or read the pipeline stages      |
| [blueprint](build/blueprint.md)       | You create or change a unit of code (`MOD`), or check the planned history (`CP`) |
| [decisions](build/decisions.md)       | You need a build decision that the design does not cover (`BD`)                  |
| [history-plan](build/history-plan.md) | You make a commit of increment 1                                                 |
