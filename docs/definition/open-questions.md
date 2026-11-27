Items this step cannot decide. Each names who resolves it.

| ID   | Question                                                                      | Why it matters                                                     | Resolved by              | Affects       |
| ---- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------ | ------------- |
| Q-1  | What plans and prices exist beyond the free plan?                             | Quotas and upgrade flow depend on it.                              | Discovery                | CAP-10, A-3   |
| Q-2  | Should high-impact actions need approval at run time?                         | A-5 treats saving as authorization; unattended runs cannot prompt. | Discovery, then design   | CAP-6, A-5    |
| Q-3  | Are teams and shared agents needed, and when?                                 | Ownership rules and permissions change.                            | Discovery                | BR-1, A-2     |
| Q-4  | Should the product offer ready-made agent templates?                          | Affects creation speed and OBJ-1.                                  | Discovery                | CAP-2, OBJ-1  |
| Q-5  | Are event or webhook triggers needed besides schedules?                       | Adds a second way to start runs.                                   | Discovery                | CAP-5         |
| Q-6  | Should failures notify outside the product (email, chat)?                     | A-11 limits notifications to in-product.                           | Discovery                | CAP-9, A-11   |
| Q-7  | Do users need to see and restore earlier configuration versions?              | Versions exist (BR-10) but no restore requirement does.            | Discovery                | CAP-3, BR-10  |
| Q-8  | Do users need several connections to the same app?                            | FR-32 allows one.                                                  | Discovery                | CAP-4         |
| Q-9  | Which privacy and data-protection obligations apply, and where do users live? | May change retention, deletion and consent requirements.           | Engineering implications | BR-20, BR-24  |
| Q-10 | Should browsing agents ever use authenticated sites?                          | A-12 forbids it.                                                   | Engineering implications | CAP-12, A-12  |
| Q-11 | Which languages after release 1?                                              | Text and formats change.                                           | Discovery                | A-10          |
| Q-12 | What is the sign-in session lifetime and idle policy?                         | Security and convenience trade-off.                                | Engineering implications | CAP-1         |
| Q-13 | Can actions already taken by a cancelled or failed run be undone?             | Cancel leaves side effects (FR-48).                                | Design                   | CAP-6, BR-3   |
| Q-14 | Should results offer review, citations or verification?                       | A-6 accepts best-effort correctness.                               | Discovery                | CAP-7, A-6    |
| Q-15 | Should repeated skipped runs with the same cause collapse into one record?    | Each due schedule that is skipped adds a run to the history.       | Design                   | CAP-5, FR-36  |
| Q-16 | How do operators authenticate and what limits their access?                   | The sign-in requirements cover users only.                         | Engineering implications | CAP-11, FR-73 |
