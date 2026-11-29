How learnability (NFR-13) and accessibility (NFR-12) are verified, and how the screens are reviewed before they are built.

## Learnability test

Participants are first-time users of the target group (A-1). The number is the one in the quality target (NFR-13). Each works alone, without documentation, on a working increment.

| Task                                                           | Journeys | Starts from                            | Pass criterion                                | Measures                                                         |
| -------------------------------------------------------------- | -------- | -------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| Create and save an agent for a chore the participant describes | J-2, J-3 | Signed-in, first-visit home            | Saved within the time in NFR-13, without help | Success, time, number of Back and Retry uses, questions answered |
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

## Cognitive walkthrough of the previews

Each top task walked over the rendered previews, step by step, asking at every step: will the person know what to do, see the control, recognise it as the way forward, and see that it worked?

| Task                                 | Path walked                                                                                            | Finding                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| T1 Read what agents produced         | Home, the first result card                                                                            | The result is readable on arrival; nothing to find                                                 |
| T2 See what needs me and fix it      | Home, Needs you, Reconnect Chat, Apps reconnected banner                                               | The fix names the app; after it, the banner names the agents that work again and offers Run it now |
| T3 Describe a chore and get a result | First-visit home, the prompt, a question, writing stages, draft review, Save and run now, the live run | Each step has one primary action; the sticky bar keeps Save and run now in view                    |
| T4 Run now and watch                 | Agents, Run now, the run page while running                                                            | Steps arrive as sentences; the note says the person may leave                                      |
| T5 See what runs next                | Home, Coming up; agent, Overview, Runs                                                                 | Both show the next time as a sentence; Coming up warns when a run cannot start                     |
| T6 Connect or reconnect an app       | Apps, Reconnect; or the fix on the home                                                                | One control per app, named with the app                                                            |
| T7 Change what an agent does         | Agent, Setup, Edit on one section, Save                                                                | Each part reads as a sentence before editing; edits are one section at a time                      |
| T8 Ask an agent                      | Agent, Chat                                                                                            | The boundary line says chat answers from what was read and does not act                            |
| T9 Pause or delete                   | Agents, the card's menu                                                                                | Delete is last, in the danger colour, behind a confirmation that names what is lost                |
| T10 Understand a limit               | Create agent at 3 of 3; Account                                                                        | The limit and the way out appear before any typing                                                 |

The heuristic review over the same previews found no open violation; Help and documentation stays open on CR-19.

## Think-aloud round

The owner, as the first participant, thinks aloud through T1 to T6 on the [previews](previews/index.html), without guidance; findings are rated by severity and traced to a screen, pattern or message. The learnability test above follows on the first built increment.

## Limits

- Testing with users needs a working interface, so the learnability test belongs to the first built increment. Until then only the walkthrough and heuristic review are possible.
- Real participants are reached only through the think-aloud round and the learnability test; the walkthrough is the designer's.
