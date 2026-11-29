How learnability (NFR-13) and accessibility (NFR-12) are verified, and how the screens are reviewed before they are built.

## Learnability test

Participants are first-time users of the target group (A-1). The number is the one in the quality target (NFR-13). Each works alone, without documentation, on a working increment.

| Task                                                           | Journeys | Starts from                            | Pass criterion                                | Measures                                                         |
| -------------------------------------------------------------- | -------- | -------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| Create and save an agent for a chore the participant describes | J-2, J-3 | Signed-in, empty dashboard             | Saved within the time in NFR-13, without help | Success, time, number of Back and Retry uses, questions answered |
| Connect an app the draft needs                                 | J-4      | A draft with a missing connection      | Connected and returned to the draft           | Success, time                                                    |
| Run the agent and find the result                              | J-5      | Saved agent                            | Finds the result and reads one item from it   | Success, time                                                    |
| Set a schedule and say when it will next run                   | J-6      | Saved agent                            | States the next due time correctly            | Success, wrong statements                                        |
| Find out why a seeded run failed and recover                   | J-9      | A failed run with a stopped connection | Reconnects and runs again                     | Success, time, path taken                                        |

- The share of participants completing the first task within the limit is compared with the target in NFR-13.
- An optional satisfaction score (System Usability Scale) is collected after the tasks. It is reported next to task success, never instead of it.
- Findings are rated by severity and traced to a screen, pattern or message.

## Accessibility audit

| Check                                     | Journeys     | Method                                                                  |
| ----------------------------------------- | ------------ | ----------------------------------------------------------------------- |
| Automated audit of every surface          | all          | Run against each state in the [screens](screens/README.md) section      |
| Keyboard-only pass                        | J-1 to J-6   | Paths in the [accessibility and responsive](accessibility.md) section   |
| Screen reader pass                        | J-1 to J-6   | One desktop and one mobile screen reader                                |
| Enlarged text and narrow width            | J-1 to J-6   | Reflow without horizontal scrolling; text enlarged                      |
| Reduced motion and high contrast settings | All surfaces | Respected, nothing lost                                                 |
| Live region behavior                      | J-5, J-7     | A run with many events and a long chat reply do not flood announcements |

The target is zero failures at the accessibility level (NFR-12).

## Review of the screens before building

A walkthrough of each task over the screen specs, step by step: will the user see the next action, understand its label, and recognize the result? Then the ten usability heuristics as a checklist.

| Heuristic                                   | Check here                                                                                                  |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Visibility of system status                 | Live run status, generation progress, reconnect banner (PAT-2, PAT-5, PAT-15)                               |
| Match with the real world                   | Glossary terms; messages in plain words (UX-14)                                                             |
| User control and freedom                    | Back in clarification, cancel generation, cancel a run, discard a draft, leaving guard                      |
| Consistency and standards                   | One status vocabulary; patterns reused (UX-6)                                                               |
| Error prevention                            | Schedule picker blocks invalid input; confirmations for destructive actions; reason before operator actions |
| Recognition rather than recall              | Selectable answers, examples, apps listed with status                                                       |
| Flexibility and efficiency                  | Run now from lists; Create reachable everywhere                                                             |
| Aesthetic and minimalist design             | Attention-first dashboard; one primary action per region                                                    |
| Recognize, diagnose and recover from errors | Failure panel with reason and next action (UX-7)                                                            |
| Help and documentation                      | Open: no help requirement exists (CR-19)                                                                    |

## Limits

- Testing with users needs a working interface, so the learnability test belongs to the first built increment. Until then only the walkthrough and heuristic review are possible.
- The walkthrough method is from memory and was not verified.

Reviewed against: 7c46060
