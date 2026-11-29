# Web client to platform (IF-5)

Resource-oriented requests over encrypted connections, versioned by path prefix, with these resources:

| Resource                          | Operations                                                           | Notes                                                                        |
| --------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Session and account               | Sign in, sign out, read, change timezone, request deletion           | Sessions are server-side (AD-14)                                             |
| Agents and configuration versions | List, read, save, pause, resume, delete; read versions               | Save creates a version (BR-10)                                               |
| Schedules                         | Set, clear, read next due                                            | Validation per BR-27                                                         |
| Creation sessions                 | Submit prompt, read next question, answer, read draft, save, discard | Step-by-step, one question at a time (BR-16)                                 |
| Connections and catalog           | List apps, start authorization, disconnect                           | Authorization returns through IF-2                                           |
| Runs                              | Request, cancel, list with filters, read                             | Refusals name the failed condition (FR-84)                                   |
| Run events                        | Read after a cursor, stream                                          | Sequence number is the cursor (AD-9)                                         |
| Results                           | Read with a run                                                      | Typed sections                                                               |
| Chat                              | Read thread, send message                                            | Replies stream                                                               |
| Dashboard                         | Read summary, briefing, notifications                                | Served from read models (NFR-1)                                              |
| Demo accounts                     | Start (without sign-in)                                              | Creates a sample workspace, refused while sign-ups are paused (BR-33, BR-34) |
| Templates                         | List                                                                 | Four templates (D-21)                                                        |
| Plan and usage                    | Read                                                                 | Quota names and reset times (FR-68)                                          |

- **Errors.** Every failure carries a reason code a program can read and a message a person can read, plus details. Quota refusals include the quota, current use and reset time (FR-69, UX-15). Standard status classes are used; failures never reveal other accounts' data.
- **Repeats.** Operations that create things accept an idempotency key, so retries from a flaky connection do not duplicate (FR-41, FR-9).
- **Idempotency window.** Keys are remembered per account and operation for a limited window set by configuration; a repeat inside the window returns the first outcome.
- **Lists.** Cursor-based paging.
- **Rate limits.** Exceeding a limit returns a reply stating when to retry.

Reviewed against: 7c46060
