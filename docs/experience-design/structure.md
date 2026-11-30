## Surfaces

The objects people think in, the surfaces built from them and the top tasks, and the navigation. Users and operators never share a screen.

### Objects

From the person's words and the top tasks, not from the tables. A draft and a briefing are objects people see but do not keep.

| Object         | What it is to the person                            | Related to                                          | What they do with it                                 | What they need to see of it                                                  | Refs                |
| -------------- | --------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------- |
| Agent          | A chore that gets done for me                       | Has runs, a schedule, apps it uses, a chat          | Run, pause, resume, delete, change its setup, ask it | Name, image, what it produces (its latest result), when it runs next, health | ENT-2, CAP-3        |
| Result         | What the agent produced                             | Belongs to one run                                  | Read, follow its links                               | Its first section at a glance, all sections on the run page                  | ENT-9, CAP-7        |
| Run            | One time the agent did the chore                    | Belongs to an agent; has steps, a result or a cause | Watch, cancel, run again, open the item it touched   | When, how it started, outcome, steps as sentences, the fix when it failed    | ENT-7, CAP-6        |
| Needs-you item | Something that stopped an agent and needs me        | Points to a run or an app                           | Fix with one action, or open                         | What happened, which agent and app, the fix                                  | FR-66, FR-28        |
| App            | A service my agents work in                         | Used by agents through skills                       | Connect, reconnect, disconnect                       | Status, what agents can read and do in it, which agents use it               | ENT-4, ENT-5, CAP-4 |
| Schedule       | When the agent runs                                 | Part of an agent                                    | Set, change, clear                                   | A sentence and the next times                                                | ENT-6, CAP-5        |
| Draft          | The agent as the platform understood my description | Becomes an agent when saved                         | Read, correct, save, discard                         | Every part in plain words, the assumptions made, the apps it needs           | ENT-10, CAP-2       |
| Plan           | What my account allows                              | Has quotas                                          | Check usage                                          | Use against each quota and when runs reset                                   | ENT-13, CAP-10      |

### Surfaces

Each surface has one purpose. Rank of the top task decides prominence: T1 and T2 lead the home, T3 is always one click away, T4 is the agent page's primary action.

| ID     | Surface           | Purpose                                                                                           | Top tasks              | Entry points                                                  | Audience  | Refs                                          |
| ------ | ----------------- | ------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------- | --------- | --------------------------------------------- |
| SRF-1  | Sign-in           | Start the demo or sign in with a provider                                                         | T3                     | Product address, session expiry, sign-out                     | Visitors  | J-1, CAP-1, UX-1                              |
| SRF-2  | Home              | Read what agents produced and clear what needs you; see what runs next                            | T1, T2, T5, T3 (empty) | After sign-in, Home in navigation                             | Users     | J-1, J-10, CAP-9, UX-10                       |
| SRF-3  | Create agent      | Describe a chore or pick a template, answer questions, wait for the draft                         | T3, T10                | Create agent in navigation, the empty home, empty agents list | Users     | J-2, CAP-2, UX-2, UX-3, UX-4                  |
| SRF-4  | Draft review      | Read and correct the draft, connect what it needs, save it                                        | T3, T6                 | End of creation                                               | Users     | J-3, CAP-2, CAP-3, UX-5                       |
| SRF-5  | Agents            | See every agent with what it produces and when it runs next                                       | T1, T9                 | Agents in navigation                                          | Users     | J-8, CAP-3, UX-6                              |
| SRF-6  | Agent             | One agent: its latest result, recent runs and schedule (Overview), and its Setup, edited in place | T4, T5, T7, T9         | Agents, home items, draft save                                | Users     | J-3, J-5, J-6, J-8, CAP-3, CAP-5, UX-8, UX-11 |
| SRF-7  | Agent chat        | Ask an agent about its work; a tab of the agent page                                              | T8                     | Chat tab on the agent page                                    | Users     | J-7, CAP-8, UX-12                             |
| SRF-8  | Runs              | Every run, filtered by status, newest first                                                       | T2, T4                 | Runs in navigation, "All runs" on the agent page              | Users     | J-9, J-10, CAP-6, UX-6                        |
| SRF-9  | Run               | Watch the steps live, read the result, or fix the cause of a failure                              | T1, T2, T4             | Home, Runs, agent page, notifications                         | Users     | J-5, J-9, CAP-6, CAP-7, UX-7                  |
| SRF-10 | Apps              | See each app's status and what agents can do in it; connect or reconnect                          | T6                     | Apps in navigation, fix actions, draft review                 | Users     | J-4, CAP-4, UX-17                             |
| SRF-11 | Account           | Plan and usage, timezone, help, sign out, delete the account                                      | T10                    | Account menu, usage line, quota refusals                      | Users     | J-1, CAP-1, CAP-10, UX-15, UX-8               |
| SRF-12 | Notifications     | The needs-you items and recent completions until viewed, from any page                            | T2                     | The bell                                                      | Users     | J-9, J-10, CAP-9, UX-9                        |
| SRF-13 | Operator console  | Service health, account lookup by metadata, suspend and reinstate with a reason, audit trail      | O1                     | Its own address and sign-in                                   | Operators | J-11, CAP-11, UX-16                           |
| SRF-14 | Privacy and terms | The privacy notice and terms, without signing in                                                  | none                   | Sign-in, account menu                                         | Everyone  | CAP-1, FR-93                                  |

### Navigation

On wide screens (1024 px and over) a sidebar: the wordmark and the bell, the Create agent button, then Home, Agents, Runs and Apps; at its foot a usage line ("34 of 100 runs this month", P-8) and the account menu (Account, Privacy and terms, Help, Sign out). Between 640 and 1023 px the sidebar narrows to icons with labels on focus and hover. On phones a top bar holds the wordmark, the bell and the account button, and a bottom bar holds Home, Agents, Create, Runs and Apps, with Create in the middle (ED-13).

Four destinations match the objects people return to: what happened (Home, Runs), what does it (Agents), where it works (Apps). Chat and Setup sit inside the agent because people ask about and change one agent at a time.

```mermaid
flowchart LR
  signin["SRF-1 Sign-in"] --> home["SRF-2 Home"]
  privacy["SRF-14 Privacy and terms"]
  signin --- privacy
  subgraph nav["Navigation, every page"]
    home
    agents["SRF-5 Agents"]
    runs["SRF-8 Runs"]
    apps["SRF-10 Apps"]
    create["SRF-3 Create agent"]
    bell["SRF-12 Notifications"]
    account["SRF-11 Account"]
  end
  create --> draft["SRF-4 Draft review"] --> agent["SRF-6 Agent: Overview, Setup"]
  agent --- chat["SRF-7 Chat tab"]
  home --> run["SRF-9 Run"]
  home --> agent
  agents --> agent
  agent --> run
  runs --> run
  bell --> run
  run -->|"fix: reconnect"| apps
  draft -->|"connect"| apps
  ops["SRF-13 Operator console, separate address"]
```

### Findability check

No card sort was run: the structure is small and the objects come straight from the top tasks. A tree test was walked by the designer for each top task against the labels above (solo scale); the owner's think-aloud round repeats it ([usability plan](evaluation.md#usability)).

| Task | Path from the home                                | Clicks |
| ---- | ------------------------------------------------- | ------ |
| T1   | Home, the result card                             | 0      |
| T2   | Home, Needs you, the fix button                   | 1      |
| T3   | Create agent, a template or a sentence            | 1      |
| T4   | Agents, the agent, Run now                        | 2      |
| T5   | Home, Coming up; or the agent, Overview, Schedule | 0 to 2 |
| T6   | Apps, Reconnect; or the fix on the home           | 1      |
| T7   | Agents, the agent, Setup                          | 2      |
| T8   | Agents, the agent, Chat                           | 2      |
| T9   | Agents, the agent, the agent menu                 | 3      |
| T10  | The usage line, or the refusal's link             | 1      |

## Concepts

Three structurally different concepts of the home and the top-task screen (the run page, where T1, T2 and T4 end), each a rough rendered preview in `previews/concepts/`. Greys only, so the structure is judged and not the look.

### Concept A: results feed

[`a-results-feed.html`](previews/concepts/a-results-feed.html). Outcome-centred. The home opens with one sentence of what happened, then a "Needs you" block, then a feed of result cards newest first, each with its useful part and one line of what the agent did. The run page is the result first, then the steps.

| Judged against  | Finding                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Answers it directly: results are readable on the home without a click, and what needs you is first                     |
| Principles      | Results first and Quiet until needed both hold; Show the work holds through the "what it did" line                     |
| Top tasks       | T1 and T2 at zero and one click. T5 (what runs next) has no place; it must be found on each agent                      |
| Weakness        | A long feed buries older agents; with three agents (P-7) a feed of one week is short, but nothing tells what is coming |

### Concept B: agent board

[`b-agent-board.html`](previews/concepts/b-agent-board.html). Object-centred. The home is a grid of agent cards: status, last result headline, next run, a Run now button; a failing card carries its fix. The run opens as a panel over the board.

| Judged against  | Finding                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Partly: one headline per agent, so reading a result still takes a click; a fresh result and a week-old one look the same            |
| Principles      | Results first only in part; the card is the agent, not what it produced. Quiet until needed holds for the failing card              |
| Top tasks       | T4 at one click, T5 visible on each card. T1 needs a click per agent                                                                |
| Weakness        | It is the category's grid (the Zapier pattern) and drifts toward configuration on the card; the panel run page is cramped on phones |

### Concept C: day timeline

[`c-day-timeline.html`](previews/concepts/c-day-timeline.html). Timeline-centred. The home is today as a vertical timeline: past runs with their results above a "now" line, upcoming runs below. The run page is a timeline of steps ending in the result.

| Judged against  | Finding                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Moment of value | Good for "what happened and what is next" in one view; a failure at 06:00 sits in order, so it is not first when a later run succeeded |
| Principles      | Quiet until needed fails: urgency is ordered by time, not by need. Show the work holds strongly on the run page                        |
| Top tasks       | T5 is the best of the three; T2 is weaker                                                                                              |
| Weakness        | Days with no runs leave an empty timeline; agents that run weekly fall off "today"                                                     |

### Merged direction

The home takes A's structure: a one-sentence briefing, "Needs you" first with the fix on each item, then the latest results readable in place. From C it takes "Coming up", a short timeline of the next runs, in a second column on wide screens and after the results on phones. From B it takes the agent card, which becomes the Agents list: each card says what the agent produces (its last result headline), when it runs next, and its health. The run page takes A's order (result or failure first) with C's steps as a numbered list of sentences. Recorded as ED-14.

## Flows

One flow per journey. Each names the surface and state at every point, including the failure exits of the definition's journeys.

### Flow for J-1 Sign up and reach a usable home

```mermaid
flowchart TB
  a["SRF-1 Sign-in: choose a provider"] --> b["Provider authenticates"]
  b -->|"success"| c["Account created, timezone detected"]
  b -->|"failed or cancelled"| a2["SRF-1 with the reason (FR-5)"]
  b -->|"account suspended"| a3["SRF-1 with the suspension notice (FR-8)"]
  c --> d["SRF-2 Home, first visit: the creation prompt and four templates (FR-65)"]
  a -->|"Try the demo"| e["Demo account with the sample workspace (FR-88)"]
  a -->|"Try the demo refused"| a4["SRF-1 with the reason (limit, full or paused)"]
  e --> d
  a -->|"Privacy and terms"| f["SRF-14 Privacy and terms, link back to SRF-1 (FR-93)"]
```

### Flow for J-2 Create an agent from a description

```mermaid
flowchart TB
  a["SRF-3 Prompt entry"] -->|"quota reached"| q["Refusal naming the quota and reset (PAT-11)"]
  a -->|"submit"| b["Clarification, one question at a time (PAT-1)"]
  b -->|"answer"| b
  b -->|"enough information or limit reached"| g["Generating with progress and cancel (PAT-2)"]
  g -->|"failure"| f["SRF-3 keeps prompt and answers, offers retry (FR-15)"]
  f --> g
  g -->|"cancel"| a
  g -->|"draft ready"| d["SRF-4 Draft review"]
```

### Flow for J-3 Review, edit and save a generated agent

```mermaid
flowchart TB
  a["SRF-4 Draft review (PAT-3)"] -->|"edit fields and skills"| a
  a -->|"app not connected"| c["Connect action, flow of J-4"]
  c --> a
  a -->|"leave with unsaved changes"| u["Confirm leaving (PAT-3)"]
  a -->|"save with an empty required field"| e["Field marked, focus moved to it"]
  e --> a
  a -->|"save"| s["SRF-6 Agent, Overview, agent active"]
```

### Flow for J-4 Connect an app an agent needs

```mermaid
flowchart TB
  a["SRF-10 Apps, or connect action on SRF-4 or SRF-6"] -->|"connect"| b["Leave the product to authorize at the app"]
  b -->|"approved"| c["Return to the origin with a success banner (PAT-12); dependent agents clear needs connection"]
  b -->|"denied or app unavailable"| d["Return to the origin with the reason (FR-27)"]
```

### Flow for J-5 Run an agent now and read the result

```mermaid
flowchart TB
  a["SRF-6 or SRF-5: run now"] -->|"paused, needs connection, active run or quota"| r["Refusal naming the condition (FR-84, PAT-11)"]
  a -->|"accepted"| b["SRF-9 Run, status queued then running, steps arriving live (PAT-5)"]
  b -->|"completed"| c["Result sections and output references"]
  b -->|"failed"| f["Failure panel: reason, explanation, next action (PAT-5)"]
```

### Flow for J-6 Schedule an agent and let it run unattended

```mermaid
flowchart TB
  a["SRF-6 Schedule editor (PAT-9)"] -->|"invalid"| e["Field marked with the problem (FR-34)"]
  e --> a
  a -->|"save"| s["Next due time shown on SRF-6 and SRF-5"]
  s --> t["At the due time, a run starts without the user"]
  t -->|"completed"| d["Result on SRF-2 and in SRF-8"]
  t -->|"skipped"| k["Skipped with its reason in SRF-8 and on SRF-6"]
```

### Flow for J-7 Ask an agent about its work

```mermaid
flowchart TB
  a["SRF-7 Chat (PAT-10)"] -->|"send"| r["Reply streams"]
  r -->|"needs a write action"| d["Decline stating chat only reads, with a Run action"]
  r -->|"needs an invalid connection"| c["Names the connection and offers Reconnect (FR-61)"]
```

### Flow for J-8 Pause, resume or delete an agent

```mermaid
flowchart TB
  a["SRF-5 or SRF-6"] -->|"pause or resume"| s["Status changes at once; queued runs noted"]
  a -->|"delete"| d["Confirmation naming consequences (PAT-6)"]
  d -->|"confirm"| x["Agent removed; return to SRF-5"]
  d -->|"cancel"| a
```

### Flow for J-9 Find out why a run failed and recover

```mermaid
flowchart TB
  a["SRF-2 Needs you item, SRF-12 or SRF-8"] --> b["SRF-9 Run with the failure panel and the cause's fix (PAT-5)"]
  b -->|"reconnect"| c["SRF-10 Apps"]
  b -->|"edit instructions"| e["SRF-6 Agent, Setup"]
  b -->|"run again"| r["New run, flow of J-5"]
  c --> r
  e --> r
```

### Flow for J-10 See what all agents did and what runs next

```mermaid
flowchart TB
  a["SRF-2 Home"] --> b["Briefing sentence"]
  b --> n["Needs you: each item with its fix, or All clear (PAT-8)"]
  n --> l["Latest results, read in place (PAT-16)"]
  l --> u["Coming up"]
  n -->|"fix"| x["The fix runs in place, or opens SRF-10"]
  l -->|"Open run"| d["SRF-9 Run"]
```

### Flow for J-11 Suspend an abusive account

```mermaid
flowchart TB
  a["SRF-13 Lookup by metadata"] --> m["Account metadata and failure reasons, no content"]
  m -->|"suspend"| r["Reason required (PAT-13)"]
  r -->|"confirm"| s["Suspended; audit record shown"]
  r -->|"cancel"| m
```

Reviewed against: 3f8b7e1
