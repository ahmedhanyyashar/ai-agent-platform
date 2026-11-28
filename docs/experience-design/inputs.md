Scope: how people see and use the product. The definition and the design are read-only. What this stage needs from them, or from other stages, is listed below as change requests.

## Constraints

- Interface text is English (A-10). Every screen works from a narrow width (A-16, UX-18).
- The accessibility level is WCAG 2.2 AA (NFR-12). First-time users must succeed unaided (NFR-13).
- Everything is text and diagrams: no design software and no images.
- No technology choice is made here. The client approach is a system design decision (CR-12).
- No brand or visual identity decision is made here. The design system fixes roles, rules and contrast, not appearance, until a brand brief exists (CR-17).

## What the earlier stages give

- From the definition: the journeys, interaction requirements, glossary, lifecycles and quality targets.
- From the design: the interface contract (resources, errors with reason codes, repeat-safe creation), live updates by server-sent events with the run event sequence as cursor (AD-9), step-by-step creation sessions, results as typed sections (D-15), and server-side sessions that expire, with the limits of P-19 and P-20 (D-30).

## Change requests

Numbering continues from the design folder.

| ID    | Needed change or decision                                                                                                                                                                                                                                                                                                                         | Stage that decides | Refs                        |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------------------------- |
| CR-12 | The web client has no technology approach: rendering, state handling, support for assistive technology and for accessibility testing. This stage states needs on it: live updates that reconnect, narrow screens, keyboard and assistive technology support. The decision is an addition to system design, made as AD-16 and AD-17 in the design. | System design      | NFR-11, NFR-12, UX-18, A-16 |
| CR-13 | Draft generation shows progress and can be cancelled, but the interface contract has no progress events or cancel operation for creation sessions.                                                                                                                                                                                                | System design      | UX-4, FR-15                 |
| CR-14 | The schedule editor shows the next three due times before saving, but the contract has no operation that computes them without saving.                                                                                                                                                                                                            | System design      | UX-11, FR-33, BR-14         |
| CR-15 | Skipped runs, refused requests and sign-in failures have causes but only failed runs have defined reason codes. Messages need stable causes.                                                                                                                                                                                                      | Definition         | FR-36, FR-47, FR-84         |
| CR-16 | Notifications stay until the run is viewed, but the unread rules across several tabs and devices are not defined.                                                                                                                                                                                                                                 | Definition         | FR-66, FR-28                |
| CR-17 | Visual identity needs a brand brief: name treatment, tone and color preferences.                                                                                                                                                                                                                                                                  | Product            | A-1, UX-6                   |
| CR-18 | Result sections can be long text, long lists or wide tables. Display rules need size limits; the design already asks for them.                                                                                                                                                                                                                    | Definition         | FR-55, ENT-9                |
| CR-19 | The definition has no help or documentation requirement. If any help exists it must sit in a consistent place.                                                                                                                                                                                                                                    | Definition         | NFR-13, NFR-12              |
