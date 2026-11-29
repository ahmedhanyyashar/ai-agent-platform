# CAP-7 Results

Serves: OBJ-1, OBJ-3 · Release: 1 · Depends on: CAP-6

What a completed run produces and how it is shown.

| ID     | Requirement                                                                                                                                           | Acceptance                                                                                                                    | Refs                    | Priority |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------- |
| FR-53  | WHEN a run completes, the platform SHALL store a result in the agent's output format and show it with the run.                                        | Given a completed run, when opened, then the result is shown in the defined sections.                                         | BR-22, ENT-9, A-6, D-29 | Must     |
| FR-54  | IF the produced output does not conform to the output format, THEN the platform SHALL fail the run with reason invalid_result and store no result.    | Given output missing a required section, when the run ends, then it is failed with invalid_result.                            | BR-22                   | Must     |
| FR-55  | The platform SHALL present results as structured content (headings, lists, tables, links) as the output format defines, not as undifferentiated text. | Given an output format with a list section, when the result is shown, then the section renders as a list.                     | ENT-9                   | Must     |
| FR-56  | WHEN a result includes items the run produced in apps, the platform SHALL show each with its app and a link to it.                                    | Given a run that created a document, when the result is shown, then the document appears with its app and link.               | ENT-9, ENT-4            | Must     |
| FR-101 | WHERE an app gives a link to an item an agent used, the platform SHALL list the link in a links section of the result.                                | Given a run that read three repository issues, when its result opens, then the links section lists the address of each issue. | D-29, D-15, A-6         | Must     |

Reviewed against: 7c46060
