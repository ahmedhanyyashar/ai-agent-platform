What success means, in numbers. Each objective has a measure, a baseline, a target and a date. Quality targets (`NFR`) and parameters (`P`) are defined in the definition ([quality](../definition/quality.md)).

## Vision

Anyone with a recurring chore across their apps can describe it in plain words and have an agent do it on schedule, with every step visible.

## North Star

**Weekly active agents**: agents with at least one completed scheduled run in the past 7 days. It counts value delivered (a chore done without the user present) rather than sign-ups. Target: 50, twelve months after release 1; baseline 0.

Input metrics that move it:

| Input                               | Measure                                                     | Drives |
| ----------------------------------- | ----------------------------------------------------------- | ------ |
| Agents created                      | First sessions that save an agent within 10 minutes         | OBJ-1  |
| Agents that run on time and succeed | Scheduled runs started on time; completed runs among starts | OBJ-2  |
| Agents that stay                    | Agents still running on schedule 4 weeks after saving       | OBJ-4  |

## Objectives

Dates are counted from release 1. A baseline of none means the product has no earlier measurement.

| ID    | Objective                                                          | Measure                                                                 | Baseline | Target         | Date         | Assumes |
| ----- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | -------- | -------------- | ------------ | ------- |
| OBJ-1 | A non-technical user gets a working agent from a plain description | First sessions that save an agent within 10 minutes                     | none     | 60% or more    | 3 months     | A-1     |
| OBJ-2 | Agents run reliably without the user present                       | Share of scheduled runs started on time                                 | none     | NFR-3          | 3 months     | A-8     |
| OBJ-3 | Users stay in control and can see what agents did                  | Runs with a complete event log; actions taken outside configured skills | none     | NFR-15, NFR-20 | at release 1 | A-5     |
| OBJ-4 | Agents become habitual                                             | Users with a scheduled agent still running 4 weeks later                | none     | 40% or more    | 12 months    | A-3     |
| OBJ-5 | Cost per completed run is sustainable                              | Average variable cost per completed run                                 | none     | NFR-16         | at release 1 | A-15    |

## Leading and lagging measures

| Objective | Leading                                        | Lagging                                           |
| --------- | ---------------------------------------------- | ------------------------------------------------- |
| OBJ-1     | Share of creation sessions that reach a draft  | Agents saved within 10 minutes of the first visit |
| OBJ-2     | Claim lag at round times                       | Share of scheduled runs started on time           |
| OBJ-3     | Share of runs with a complete event log        | Actions outside configured skills found in audits |
| OBJ-4     | Agents with a scheduled run in the last 7 days | Agents still running after 4 weeks                |
| OBJ-5     | Model calls per run against the budget         | Average cost per completed run                    |

## Experience goals

Measured with the HEART categories: happiness (a short rating after a result), engagement (runs per active agent), adoption (agents saved per first session), retention (OBJ-4) and task success (the learnability test, NFR-13).
