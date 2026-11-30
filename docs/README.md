Every project document and when to read it. Items are identified by ID (`OBJ`, `A`, `ACT`, `ENT`, `CAP`, `FR`, `J`, `BR`, `P`, `NFR`, `UX`, `Q`, `D`, `CR`, `IF`, `QS`, `COMP`, `TH`, `AD`, `SRF`, `PAT`, `DS`, `ED`, `SP`, `SL`, `PD`, `MOD`, `CP`); an ID is defined in one document and only referenced elsewhere. One document answers one question; its sections hold the parts.

## Across the stages

| Document                              | Read it when                                                                                                                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [architecture](architecture.md)       | You need how the system is built: constraints, context, quality drivers (`QS`), structure (`COMP`), data, runtime, deployment, cross-cutting concerns, technology |
| [change requests](change-requests.md) | You need what one stage asked of another, who decides it and its status (`CR`)                                                                                    |
| [backlog](backlog.md)                 | You need what the product does about each family of the product map                                                                                               |
| [contributing](../CONTRIBUTING.md)    | You run a command, name a file, test or commit, or read the pipeline stages                                                                                       |

## Discovery and strategy

| Document                         | Read it when                                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [brief](discovery/brief.md)      | You need the problem, the target users, the objectives (`OBJ`), the assumptions (`A`), the scope or the constraints   |
| [strategy](strategy/strategy.md) | You need the diagnosis, objectives, business model, pricing, positioning, go-to-market, release scope or the decision |

## Definition

| Document                                   | Read it when                                                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| [glossary](definition/glossary.md)         | You name anything in the product, the code or the interface                                                                   |
| [domain](definition/domain.md)             | You need the actors (`ACT`), entities (`ENT`), their lifecycles, the business rules (`BR`) or parameters (`P`)                |
| [requirements](definition/requirements.md) | You build or check a capability (`CAP`, `FR`), a journey (`J`), an interaction requirement (`UX`) or a quality target (`NFR`) |
| [decisions](definition/decisions.md)       | You need why the definition says what it says (`D`), or the open questions (`Q`)                                              |

## System design

| Document                                  | Read it when                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------- |
| [interfaces](system-design/interfaces.md) | You change or call an interface: its operations, data, errors and versioning (`IF`) |
| [threats](system-design/threats.md)       | You touch a trust boundary or handle personal or secret data (`TH`)                 |
| [decisions](system-design/decisions.md)   | You need why the system is built the way it is (`AD`)                               |

## Experience design

| Document                                            | Read it when                                                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [research](experience-design/research.md)           | You need the moment of value, the top tasks, the audit, the competitive study or the design principles |
| [structure](experience-design/structure.md)         | You need the objects, surfaces (`SRF`) and navigation, the concepts explored, or a journey's flow      |
| [design system](experience-design/design-system.md) | You style anything: tokens, components (`DS`) and the kit mapping                                      |
| [patterns](experience-design/patterns.md)           | You build a recurring interaction (`PAT`) or need how it meets the accessibility target                |
| [content](experience-design/content.md)             | You write any label, status word or message                                                            |
| [screens](experience-design/screens.md)             | You build a surface: its content, primary action and states                                            |
| [previews](experience-design/previews/index.html)   | You need to see a screen as designed                                                                   |
| [evaluation](experience-design/evaluation.md)       | You need the critique rounds or the usability plan and its results                                     |
| [decisions](experience-design/decisions.md)         | You need why the experience is designed the way it is (`ED`)                                           |

## Planning

| Document                           | Read it when                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [plan](planning/plan.md)           | You need the order, increments, spikes (`SP`), release plan, verification plan or the definition of done |
| [slices](planning/slices.md)       | You build a slice (`SL`)                                                                                 |
| [decisions](planning/decisions.md) | You need why the work is ordered the way it is (`PD`)                                                    |

## Build

| Document                                        | Read it when                                                                     |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| [blueprint](build/blueprint.md)                 | You create or change a unit of code (`MOD`), or check the planned history (`CP`) |
| [slice records](build/slice-records.md)         | You need the evidence that a slice is done                                       |
| [increment reviews](build/increment-reviews.md) | You need an increment's review and gate run                                      |
| [history plan](build/history-plan.md)           | You make a commit of increment 1                                                 |
| [decisions](build/decisions.md)                 | You need a build decision that the design does not cover (`BD`)                  |
