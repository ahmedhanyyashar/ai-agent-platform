# CAP-12 Web browsing for agents

Serves: OBJ-1 · Release: 2 · Depends on: CAP-6

Release 2: agents reading websites during runs within safety limits.

| ID    | Requirement                                                                                                                                       | Acceptance                                                                                                                        | Refs              | Priority |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------- | -------- |
| FR-77 | WHERE a skill grants web browsing, the agent SHALL be able to open pages, read content and follow links on websites during a run.                 | Given a browsing skill, when a run is told to read a page, then the page content is available to the run.                         | ACT-7, ENT-3      | Should   |
| FR-78 | WHILE browsing, the platform SHALL record each visited address as a run event.                                                                    | Given a run that visits 3 pages, when its events are read, then 3 visit events with addresses exist.                              | ENT-8             | Should   |
| FR-79 | IF a browsing agent would sign in to a site, enter payment details or submit a purchase, THEN the platform SHALL refuse the action and record it. | Given a page with a login form, when the agent tries to submit credentials, then it is refused and an event records it.           | BR-21, A-12, D-26 | Should   |
| FR-80 | IF a website is unreachable or blocks access, THEN the platform SHALL record the failure as a run event.                                          | Given an unreachable address, when visited, then an event records the failure and the run continues or fails by its normal rules. | ACT-7, ENT-8      | Should   |
| FR-81 | WHERE the user lists allowed sites for a browsing skill, the agent SHALL visit only those sites.                                                  | Given an allow list of one site, when the agent follows a link to another site, then the visit is refused and recorded.           | ENT-3             | Should   |

Reviewed against: 7c46060
