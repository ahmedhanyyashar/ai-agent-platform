Every surface, who uses it and how they reach it. Users and operators have separate navigation and never share a screen.

```mermaid
flowchart LR
  signin["SRF-1 Sign-in"] --> dash["SRF-2 Dashboard"]
  dash --> agents["SRF-5 Agents list"]
  dash --> runs["SRF-8 Runs list"]
  dash --> notes["SRF-12 Notifications"]
  dash --> create["SRF-3 Create agent"]
  create --> draft["SRF-4 Draft review"]
  draft --> detail["SRF-6 Agent detail"]
  agents --> detail
  detail --> chat["SRF-7 Agent chat"]
  detail --> rundetail["SRF-9 Run detail"]
  runs --> rundetail
  notes --> rundetail
  detail --> apps["SRF-10 Apps"]
  dash --> plan["SRF-11 Plan and account"]
  ops["SRF-13 Operator console"]
```

Primary navigation for users: Dashboard, Agents, Runs, Apps, Plan and account. Create agent is always reachable. Notifications are reached from the header. The operator console is a separate address with its own sign-in and navigation (ED-1).

| ID     | Surface           | Purpose                                                                                      | Audience  | Serves                                   | Entry points                                   | Refs             |
| ------ | ----------------- | -------------------------------------------------------------------------------------------- | --------- | ---------------------------------------- | ---------------------------------------------- | ---------------- |
| SRF-1  | Sign-in           | Authenticate with an identity provider                                                       | Visitors  | J-1, CAP-1                               | Product address, session expiry, sign-out      | UX-1, UX-14      |
| SRF-2  | Dashboard         | See what needs attention, status counts, briefing, latest results and upcoming runs          | Users     | J-1, J-10, CAP-9                         | After sign-in, primary navigation              | UX-10            |
| SRF-3  | Create agent      | Describe a chore, answer clarifications, wait for the draft                                  | Users     | J-2, CAP-2                               | Create action, empty states                    | UX-2, UX-3, UX-4 |
| SRF-4  | Draft review      | Review and edit a generated configuration and save it                                        | Users     | J-3, CAP-2, CAP-3                        | End of creation                                | UX-5             |
| SRF-5  | Agents list       | Find an agent; see status, schedule and last run at a glance                                 | Users     | J-8, CAP-3                               | Primary navigation, dashboard items            | UX-6             |
| SRF-6  | Agent detail      | Read and edit configuration and schedule, see needed connections, run, pause, resume, delete | Users     | J-3, J-5, J-6, J-8, CAP-3, CAP-5, CAP-12 | Agents list, draft save, dashboard             | UX-8, UX-11      |
| SRF-7  | Agent chat        | Ask an agent about its work                                                                  | Users     | J-7, CAP-8                               | Agent detail                                   | UX-12            |
| SRF-8  | Runs list         | Browse runs of one agent or all, filter by status                                            | Users     | J-9, J-10, CAP-6                         | Primary navigation, agent detail, dashboard    | UX-6             |
| SRF-9  | Run detail        | Watch events live, read the result, understand a failure                                     | Users     | J-5, J-9, CAP-6, CAP-7, CAP-12           | Runs list, dashboard, notifications            | UX-7             |
| SRF-10 | Apps              | See apps and connection status; connect, reconnect, disconnect                               | Users     | J-4, CAP-4                               | Primary navigation, agent detail, draft review | UX-17            |
| SRF-11 | Plan and account  | See plan and usage, change timezone, delete the account                                      | Users     | J-1, CAP-1, CAP-10                       | Primary navigation, quota refusals             | UX-15, UX-8      |
| SRF-12 | Notifications     | List items needing attention until viewed                                                    | Users     | J-9, J-10, CAP-9                         | Header indicator                               | UX-9             |
| SRF-13 | Operator console  | Service health, account lookup by metadata, suspend and reinstate, audit trail               | Operators | J-11, CAP-11                             | Separate address and sign-in                   | UX-16            |
| SRF-14 | Privacy and terms | The privacy notice and the terms, readable without signing in                                | Everyone  | CAP-1                                    | Link on the sign-in surface and in the footer  | UX-1             |

Reviewed against: 7c46060
