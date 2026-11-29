Scope: how people see and use the product. The definition and the system design are read-only here. What this stage needs from them is listed as change requests.

## Moment of value

People come back to read what their agents did while they were away, and to deal with the one thing that needs them, in under a minute.

The person is a non-technical professional or solo operator (A-1). The visit is short: a morning look at the latest results, sometimes a fix, now and then a new chore described. The first visit has its own moment: a sentence typed or a template chosen, a draft that reads like the chore, and a first result in the same sitting (OBJ-1).

So the home shows results, not counts: the useful part of each latest result, readable without opening it, and what needs the person, each with the one action that clears it. Everything that went well stays quiet.

## Top tasks

Ranked by how often the task happens and how much it matters when it does. Rank decides prominence on the surface that serves it ([surfaces](surfaces.md)).

| Rank | Task                                                                  | Frequency                 | Why it matters                                          | Journeys  |
| ---- | --------------------------------------------------------------------- | ------------------------- | ------------------------------------------------------- | --------- |
| T1   | Read what my agents produced since I last looked                      | Daily                     | It is the reason to come back                           | J-10, J-5 |
| T2   | See what needs me and fix it (a failed run, an app needing reconnect) | Weekly, critical          | A broken agent silently stops doing the chore           | J-9, J-4  |
| T3   | Describe a chore and get a working agent with a first result          | First visit, then monthly | The first result decides whether the person stays       | J-2, J-3  |
| T4   | Run an agent now and watch what it does                               | Weekly                    | Trust comes from seeing the steps and the links         | J-5       |
| T5   | See what runs next and change when an agent runs                      | Weekly                    | The person plans around the agent                       | J-6, J-10 |
| T6   | Connect or reconnect an app                                           | Rare, critical            | Without it nothing runs                                 | J-4       |
| T7   | Change what an agent does (instructions, output format, skills)       | Monthly                   | The first draft is rarely the last                      | J-3       |
| T8   | Ask an agent about its work                                           | Occasional                | Answers questions about results without reading history | J-7       |
| T9   | Pause, resume or delete an agent                                      | Rare                      | Control over what runs                                  | J-8       |
| T10  | Understand a refusal for a limit and what to do                       | Rare, critical at a limit | A refusal without a next step feels like a dead end     | J-2, J-5  |
| O1   | Find an account and suspend or reinstate it with a reason (operator)  | Rare, critical            | Abuse must stop quickly and leave a trail               | J-11      |

## Constraints

- Interface text is English (A-10, UX-14). Every screen works from 360 px wide without horizontal scrolling (A-16, UX-18); previews are judged at 390 and 1440.
- The accessibility target is WCAG 2.2 AA (NFR-12). First-time users succeed unaided (NFR-13).
- Release 1 runs on the sample workspace and three real apps (A-4); a demo account sees only sample apps (FR-99). Real content in previews uses those apps.
- Model output is best effort (A-6): results are shown as produced, with what the agent did and links to check it.
- The interface notifies in the product only (A-11).
- No technology or component library is chosen here; the client is a system design decision (AD-16, AD-17). Previews are static pages.

## Brand brief

There is no brand brief and no owner of brand identity. The working name is Agent Platform, set as a plain wordmark. This stage sets the visual direction (personality, type, colour, space, components) in the [design system](design-system.md) (ED-15), which answers CR-17. A later brand brief changes token values, not structure.

## Change requests

Numbering continues from the earlier stages. Status is the state of the request against the contract as it is.

| ID    | Needed change or decision                                                                                                                                                                                               | Stage that decides | Status   | Refs                 |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | -------- | -------------------- |
| CR-12 | The web client needs a technology approach that supports live updates that reconnect, narrow screens, keyboard and assistive technology                                                                                 | System design      | Answered | NFR-11, NFR-12, A-16 |
| CR-13 | Draft generation shows named stages and can be cancelled; the creation session contract has no progress events or cancel operation                                                                                      | System design      | Open     | UX-4, FR-15          |
| CR-14 | The schedule editor shows the next three due times before saving; the contract computes due times only for a saved schedule                                                                                             | System design      | Open     | UX-11, FR-33         |
| CR-15 | Skipped runs, refused requests and sign-in failures need stable causes; the build gives them (skip and refusal conditions, sign-in reasons), and the content keys its messages on them                                  | Definition         | Answered | FR-36, FR-84, FR-5   |
| CR-16 | A notification stays until its run is viewed; the unread rule across tabs and devices is not defined                                                                                                                    | Definition         | Open     | FR-66                |
| CR-17 | Visual identity needs a brand brief                                                                                                                                                                                     | Product            | Answered | A-1, UX-6            |
| CR-18 | Result sections can be long text, long lists or wide tables; display rules need size limits per section type                                                                                                            | Definition         | Open     | FR-55                |
| CR-19 | Help has no requirement; the design places a Help link in the account menu that opens the support path                                                                                                                  | Definition         | Open     | NFR-13               |
| CR-20 | The dashboard's latest results carry the first section of each result (its name, type and a value cut to 280 characters or 3 list items), so the home shows what was produced without opening each run                  | System design      | Open     | FR-64, FR-55, UX-10  |
| CR-21 | Each run event carries a short plain detail from the adapter (for example "14 messages", "Posted to #team") and the output reference it touched, so the steps read as sentences; without it the step label stands alone | System design      | Open     | FR-43, FR-102, UX-7  |
| CR-22 | An agent's image is one key from a fixed set of line icons, so it renders the same everywhere; an unknown key falls back to the agent's initial                                                                         | System design      | Open     | FR-12, FR-19         |
| CR-23 | Template names use the glossary: the inbox and channel templates are named "Inbox summary" and "Channel catch-up", because "digest" is an avoided word                                                                  | Definition         | Open     | FR-96, D-21          |
| CR-24 | The agents list carries each agent's last result headline (as CR-20) and next due time, so a card says what the agent produces                                                                                          | System design      | Open     | FR-19, FR-40         |
