# CAP-3 Agent management

Serves: OBJ-3, OBJ-4 · Release: 1 · Depends on: CAP-2

Listing, editing, versioning, pausing, resuming and deleting agents.

| ID    | Requirement                                                                                                                                                                  | Acceptance                                                                                                                                       | Refs               | Priority |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------- |
| FR-19 | The platform SHALL list the user's agents showing name, image, status, schedule summary, last run status and a needs-connection indicator.                                   | Given 2 agents, when the list opens, then both appear with those six attributes.                                                                 | ENT-2, BR-4, D-20  | Must     |
| FR-20 | WHEN the user saves a change to name, image, description, objective, instructions, skills, output format or schedule, the platform SHALL create a new configuration version. | Given version 1, when the user saves an edited objective, then version 2 exists and version 1 remains the one recorded on earlier runs.          | BR-10, ENT-2, D-24 | Must     |
| FR-21 | IF name, objective, instructions or output format is empty on save, THEN the platform SHALL refuse the save and identify the field.                                          | Given an empty objective, when saving, then the save is refused and the objective is marked.                                                     | BR-5               | Must     |
| FR-22 | WHEN the user pauses an agent, the platform SHALL start no further runs for it while a run already in progress continues.                                                    | Given a running agent, when paused, then the run completes normally and no later scheduled run starts.                                           | BR-7               | Must     |
| FR-23 | WHEN the user resumes an agent, the platform SHALL recompute its next due time from the current time.                                                                        | Given a paused daily agent missed yesterday, when resumed, then the next run is the next daily occurrence and yesterday is not made up.          | BR-15              | Must     |
| FR-24 | WHEN the user confirms deletion of an agent, the platform SHALL cancel its active run and remove its schedule, runs, results and chat.                                       | Given an agent with history, when deletion is confirmed, then none of its data remains; when deletion is not confirmed, then everything remains. | BR-11              | Must     |

Reviewed against: 7c46060
