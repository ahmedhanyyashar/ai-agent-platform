The objects people think in, the surfaces built from them and the top tasks, and the navigation. Users and operators never share a screen.

## Objects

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

## Surfaces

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

## Navigation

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

## Findability check

No card sort was run: the structure is small and the objects come straight from the top tasks. A tree test was walked by the designer for each top task against the labels above (solo scale); the owner's think-aloud round repeats it ([usability plan](usability-plan.md)).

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
