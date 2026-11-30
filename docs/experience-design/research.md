## Inputs

Scope: how people see and use the product. The definition and the system design are read-only here. What this stage needs from them is listed as change requests.

### Moment of value

People come back to read what their agents did while they were away, and to deal with the one thing that needs them, in under a minute.

The person is a non-technical professional or solo operator (A-1). The visit is short: a morning look at the latest results, sometimes a fix, now and then a new chore described. The first visit has its own moment: a sentence typed or a template chosen, a draft that reads like the chore, and a first result in the same sitting (OBJ-1).

So the home shows results, not counts: the useful part of each latest result, readable without opening it, and what needs the person, each with the one action that clears it. Everything that went well stays quiet.

### Top tasks

Ranked by how often the task happens and how much it matters when it does. Rank decides prominence on the surface that serves it ([surfaces](structure.md#surfaces)).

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

### Constraints

- Interface text is English (A-10, UX-14). Every screen works from 360 px wide without horizontal scrolling (A-16, UX-18); previews are judged at 390 and 1440.
- The accessibility target is WCAG 2.2 AA (NFR-12). First-time users succeed unaided (NFR-13).
- Release 1 runs on the sample workspace and three real apps (A-4); a demo account sees only sample apps (FR-99). Real content in previews uses those apps.
- Model output is best effort (A-6): results are shown as produced, with what the agent did and links to check it.
- The interface notifies in the product only (A-11).
- No technology or component library is chosen here; the client is a system design decision (AD-16, AD-17). Previews are static pages.

### Brand brief

There is no brand brief and no owner of brand identity. The working name is Agent Platform, set as a plain wordmark. This stage sets the visual direction (personality, type, colour, space, components) in the [design system](design-system.md) (ED-15), which answers CR-17. A later brand brief changes token values, not structure.

## Audit

Heuristic evaluation of the built product on branch `inc-1`, against Nielsen's ten usability heuristics. Scope: the top tasks of the [inputs](research.md#inputs). First pass: a demo account, doing T1 to T10 in the running product at 1440 and 390 px. Second pass: each violation recorded below with its screenshot. States that need a reasoning service (a draft, a running or finished run) are judged from the product's own screenshots in `docs/images`, taken with intercepted answers.

Severity: 4 blocks the moment of value or a top task; 3 a top task needs effort or help; 2 slows or confuses; 1 cosmetic.

### Summary

The product works and every requirement has a control, but the screens are arranged by requirement, not by what the person comes back for. The home reports counts and dates instead of what the agents produced; the agent page is its edit form; identifiers and system names reach the main path; and the visual layer is one grey column with black buttons, so nothing leads the eye. These are structural findings: a new look on the same structure would not fix them.

### Findings

| #   | Where              | Finding                                                                                                                                                                                                                                                             | Heuristic                                          | Severity | Evidence                                                               | Recommendation                                                                                                                                |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | -------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Dashboard          | With data, the dashboard leads with counts ("Completed 3, Failed 1, Running 1, Skipped 0") and a briefing that repeats them ("1 run completed in the last 24 hours"). Latest results are an agent name and a timestamp, so reading a result takes a click per agent | H8 Aesthetic and minimalist design; H6 Recognition | 4        | `docs/images/dashboard.light.png`                                      | Lead with what was produced: each latest result's first section on the home (CR-20); the briefing says what changed, in one sentence          |
| A2  | Dashboard          | The needs-attention item reads "Failed Channel catch-up Access to an app stopped working during this run." It does not name the app and offers no fix; the fix is two pages away                                                                                    | H9 Recover from errors                             | 3        | `docs/images/dashboard.light.png`                                      | Each item names the cause with the app and carries its one fix action ("Reconnect Chat")                                                      |
| A3  | Dashboard, empty   | The empty home is a card with a full-width black button and a Sign out button in the page body. It does not say what an agent does, show a template or show that sample apps are ready                                                                              | H10 Help; H6 Recognition                           | 3        | `audit-dashboard.png`                                                  | The empty home is a first-run page: one prompt field, the four templates with what each delivers, and the note that sample apps are connected |
| A4  | All                | Seven top links centred in a bar, with the count inside a label ("Notifications (0 new)"). At 390 px they wrap to two lines and push content down                                                                                                                   | H4 Consistency; H8                                 | 3        | `audit-dashboard-390.png`                                              | A sidebar on wide screens and a bottom bar on phones with four destinations; notifications as a bell with a numeric badge                     |
| A5  | Agent detail       | The agent page is its edit form: Run now, Chat, Pause and Delete, then every configuration field as an input. It shows no result and no runs, so "what does this agent do for me" has no answer                                                                     | H8; H2 Match with the real world                   | 4        | `docs/images/agent.light.png`                                          | The agent page shows the latest result, recent runs and the schedule; the setup is a separate tab, read first and edited in place             |
| A6  | Agent detail       | "Version 2" sits next to the status at the top of the page                                                                                                                                                                                                          | H2                                                 | 2        | `docs/images/agent.light.png`                                          | Versions belong to history: shown on a run ("Ran with the setup of 28 Nov") and in Setup's history, not in the header                         |
| A7  | Run detail         | Events are identifiers with outcomes (`chat.read_messages: succeeded`); "Configuration version 1" has its own box above the result                                                                                                                                  | H2                                                 | 3        | `docs/images/run-result.light.png`, `docs/images/run-failed.light.png` | Steps as sentences from the catalog ("Read messages in Chat"), each with its detail and link (CR-21); the version moves into run details      |
| A8  | Run detail, failed | "What happened" is red body text and the action is "Reconnect the app", which does not say which app                                                                                                                                                                | H9                                                 | 3        | `docs/images/run-failed.light.png`                                     | A failure panel: what happened, which app, the one fix named with the app, then the steps up to the failure                                   |
| A9  | Create agent       | Templates are four name chips with no description, so the person cannot tell what each delivers or which apps it uses. The example sits under the field in faint text                                                                                               | H6; H10                                            | 2        | `audit-create.png`                                                     | Templates as rows: name, what it delivers, the apps it uses, and when it runs                                                                 |
| A10 | Create agent       | A failed start reads "The reasoning service is not available right now." It names an internal service and gives no next step                                                                                                                                        | H9; H2                                             | 3        | `audit-create-failed.png`                                              | "We could not start building your agent. Your description is kept. Try again in a minute." with a Try again button                            |
| A11 | Apps               | Every app is a large card listing actions with "(read)" and "(write)" suffixes. Real apps show "Not available" with no reason and no action                                                                                                                         | H1 Visibility of status; H9                        | 2        | `audit-apps.png`                                                       | A compact list: app, what agents can do with it in two groups (read, act), the status and its one action; an unavailable app says why         |
| A12 | Plan and account   | The page's only filled button is "Change timezone", full width. The timezone is a free text field. The reset date is raw ("2026-12-01 (UTC)") and the meters are grey bars without a near-limit state                                                               | H5 Error prevention; H8; H2                        | 2        | `audit-account.png`                                                    | Usage first with numbers and a near-limit state; the timezone as a searchable select; dates in words ("Resets 1 December")                    |
| A13 | Runs list          | Status filters show raw lowercase values ("queued", "running", "skipped"); the empty list has no next action                                                                                                                                                        | H4; H9                                             | 2        | `audit-runs.png`                                                       | Filters in the status vocabulary with counts; the empty list offers Run an agent or Create agent                                              |
| A14 | Sign-in            | A heading, a tagline and a small secondary "Try the demo" button. The page does not say what the demo contains or how long it lasts                                                                                                                                 | H10; H1                                            | 2        | `audit-sign-in.png`                                                    | Say what the person gets ("sample mail, documents and chat, kept for 24 hours"), and make the start of the demo the one primary action        |
| A15 | All                | Times are absolute with "UTC" appended everywhere ("30 Nov 2026, 07:30 (UTC)"), never relative                                                                                                                                                                      | H2                                                 | 2        | `docs/images/agent.light.png`                                          | Relative for the near past and future ("in 2 hours", "Yesterday at 08:00"), exact time on the same line; the zone only in settings            |
| A16 | All                | One centred 720 px column at every width; black for every filled button; dark mode is the light greys inverted. Nothing leads the eye, and the wide screen is unused                                                                                                | H8                                                 | 2        | `audit-dashboard.png`, `docs/images/dashboard.dark.png`                | A visual direction with one accent for the primary action, a layout that uses width for a second column, and a dark palette of its own        |
| A17 | Dashboard          | Sign out is a button in the home's body                                                                                                                                                                                                                             | H4                                                 | 1        | `audit-dashboard.png`                                                  | Sign out in the account menu                                                                                                                  |

### Deliberate trade-offs, not defects

- Real apps show as unavailable in this environment because no provider keys are configured; that is the environment, not the design. The missing reason text is the defect.
- Chat answers without app reads in the first build (BD-33); the read-only boundary message is still required.

### Screenshots

Captured from the running product, demo sign-in, 29 November 2026: `references/audit-sign-in.png`, `audit-dashboard.png`, `audit-dashboard-390.png`, `audit-create.png`, `audit-create-failed.png`, `audit-apps.png`, `audit-account.png`, `audit-runs.png`. States with data come from the product's own screenshots in `docs/images`.

## Competitive study

The products studied for the top tasks of the [inputs](research.md#inputs), what each does well and badly, and the patterns this product takes and beats. Screenshots are of the products' public pages, documentation and product videos, captured 29 November 2026 at 1440 px and reduced to 720 px, in `references/`. Each image remains the property of its company and is kept here for design study only.

### Products and why

| Product                 | Kind                | Why it was chosen                                                                                                          | Screenshots                                                                               |
| ----------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Zapier Agents           | Direct              | The largest automation vendor's agent product: agents from a prompt across thousands of apps, on command and on a schedule | `zapier-agents-1.png` (agent list), `-2` (usage in the sidebar), `-3` (new agent)         |
| Lindy                   | Direct              | Prompt-first agents for non-technical professionals, sold on delivered outcomes ("your daily brief")                       | `lindy-1.png` (prompt and examples), `-2` (daily brief), `-3` (scheduled outcome in chat) |
| Relevance AI            | Direct              | Agent teams for operations staff, with monitoring and evaluation                                                           | `relevance-ai-1.png`, `-2`                                                                |
| n8n                     | Direct, the builder | The workflow-builder alternative the positioning argues against, with the best execution history in the category           | `n8n-2.png` (canvas), `n8n-executions-1.png` (execution list)                             |
| ChatGPT scheduled tasks | Neighbour, chat     | The chat-assistant alternative: tasks created in conversation, run on a schedule                                           | `chatgpt-tasks-1.png` (Scheduled page), `-2` (confirmation in chat)                       |
| Linear                  | Neighbour, density  | Best in class for a dense, calm work tool, keyboard paths, an inbox of what needs you, and agents shown as actors          | `linear-1.png`, `-2` (activity with agent actions), `linear-inbox-1.png`                  |
| Superhuman              | Neighbour, inbox    | Best in class for triaging what needs you, fast, with a split by importance                                                | `superhuman-1.png`                                                                        |

### How each handles the top tasks

| Task                         | Zapier Agents                                                                                            | Lindy                                                                                                  | Relevance AI                                 | n8n                                               | ChatGPT tasks                                                                                | Linear, Superhuman                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| T1 Read results              | Results live in "All activity", a log per agent; the agent grid shows instructions, not outcomes         | Results arrive where the person already works (Slack, mail): "Brief ready, 7:00 AM" with what was done | Dashboards of tasks run and pipeline figures | Per-run data inside each node of an execution     | A message in the task's conversation, plus a push or mail notice                             | Linear's activity names who did what ("Linear moved from Todo to In Progress, just now")                              |
| T2 What needs me             | A toggle and last-run line per card; failures are found in activity                                      | Not visible on public pages; the outcome card shows only successes                                     | Monitoring views for operators               | Execution list filtered by Failed, with retry     | Notification only                                                                            | Linear Inbox splits Priority from Other; Superhuman splits Important from Other with counts; both make "done" visible |
| T3 Create from a description | A modal: templates on the left, "What would you like this agent to do?" on the right, built by a copilot | A prompt box on the first screen with example chips ("Chase invoices", "Client reports")               | Templates and a builder of tools and agents  | A blank canvas of nodes, triggers and credentials | Ask in a conversation; the reply restates it in plain words ("I'll check your Gmail hourly") | Not applicable                                                                                                        |
| T4 Run now and watch         | Test runs inside the builder                                                                             | Not visible publicly                                                                                   | Run view with steps                          | Runs node by node, each lit as it completes       | Runs at the time only                                                                        | Not applicable                                                                                                        |
| T5 What runs next            | Trigger shown in the agent's configuration                                                               | The schedule is a label on the outcome ("every weekday, 7:00 AM")                                      | Triggers in configuration                    | Trigger node on the canvas                        | The Scheduled page lists tasks with their next time                                          | Not applicable                                                                                                        |
| T6 Connect an app            | Per app inside the agent builder                                                                         | "Plugs into your tools", 3,000+ integrations                                                           | Integrations page                            | Credentials per node                              | Connectors in settings                                                                       | Not applicable                                                                                                        |
| T10 Limits                   | "Activities 36/400" always in the sidebar, with Upgrade                                                  | Credits shown in the offer ("$50 in free credits")                                                     | Credits                                      | Executions per plan                               | Hidden until a limit is hit                                                                  | Not applicable                                                                                                        |

### Strengths and weaknesses

| Product       | Strengths                                                                                                                                                          | Weaknesses                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Zapier Agents | Templates are many and named by outcome; app icons on each agent; usage is always visible and calm                                                                 | The grid is configuration: card text is the instructions, cut mid-word ("Daily External ..."); an on/off toggle on each card is easy to hit by mistake; a "Beta" label in the product |
| Lindy         | Starts from a sentence on the first screen; sells the outcome, not the machinery; the outcome card lists what was done ("Read 48 new emails, checked 3 calendars") | The persona ("hire Lindy") blurs what the agent is; results scattered across other apps leave no single place to review or recover                                                    |
| Relevance AI  | Monitoring and evaluation of agents                                                                                                                                | Written for operations specialists: "factories", "tools", "workforce"; leads with counts ("12,400 tasks run")                                                                         |
| n8n           | The execution list and per-step data are the best record of what ran; retry from a failed run                                                                      | Everything is a node, a credential or JSON; needs the workflow skill the target user lacks                                                                                            |
| ChatGPT tasks | Creation is a sentence and the confirmation restates it plainly; an empty Scheduled page says what is missing                                                      | Results are buried in conversations; no steps, no links to what was touched, no failure recovery                                                                                      |
| Linear        | Calm density: small type, hairlines, one accent; keyboard everywhere; agents appear as named actors in activity; an inbox for what needs you                       | Built for teams who live in it all day; density that suits them would overwhelm an occasional visitor                                                                                 |
| Superhuman    | Split by importance with counts; speed; "done" is a state you reach                                                                                                | Its gestures and shortcuts are learned; a casual visitor will not learn them                                                                                                          |

### Patterns taken, and how this product beats them

| Pattern                         | Seen in                  | What this product does instead                                                                                                                                           | Principle (see principles)        |
| ------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| Outcome card                    | Lindy                    | The home shows the useful part of each result, with what the agent did in one line and links to the items, in one place rather than scattered across apps (CR-20, CR-21) | Results first; Show the work      |
| Prompt on the first screen      | Lindy, ChatGPT           | The empty home is the prompt with four templates, each saying what it delivers and which sample app it uses, so the first result needs no connection                     | Describe, then refine             |
| Plain restatement of a schedule | ChatGPT                  | The schedule is a sentence ("Every weekday at 08:00") with the next three times before saving (PAT-9)                                                                    | Describe, then refine             |
| Split by importance             | Linear Inbox, Superhuman | "Needs you" sits above everything else and is empty most days; each item carries its one fix, so it can be cleared from the home ("All clear" when empty)                | Quiet until needed                |
| Agents as named actors          | Linear activity          | Run steps read as sentences with the app and a link ("Posted a summary to #team in Chat"), the identifier only behind Details                                            | Show the work                     |
| Execution history with filters  | n8n                      | The runs list uses the status words with counts, groups repeated skips (FR-104), and a failed run opens on its fix                                                       | Quiet until needed; Show the work |
| Always-visible usage            | Zapier                   | One quiet line in the sidebar ("34 of 100 runs this month"), turning to the warning colour near the limit, linking to the plan                                           | Quiet until needed                |
| Template rows                   | Zapier                   | Four, not hundreds, each runnable on the sample workspace (FR-97)                                                                                                        | Describe, then refine             |

### Where this product is weaker, and why that is accepted

- Breadth: three real apps against thousands. Accepted; release 1 is a showcase on the sample workspace (A-4), and the catalog grows without changing the structure.
- No delivery into other apps (Lindy, ChatGPT notify where people are). Accepted by A-11; agents can post to Chat as an action, and the product notifies in-product.
- Linear's keyboard depth. Accepted; the occasional visitor gets complete keyboard paths (UX-13) but no shortcut layer to learn.

## Principles

Four principles, each a stand on a trade-off this product meets on every screen. Later decisions cite them by name.

### Results first

**What an agent produced comes before how it is set up.** The home, the agents list and the agent page each lead with the latest result; setup is one level down, read before it is edited.

The trade-off: configuration is what the system holds, and showing it first is easy and complete. But people come back for the chore done, not for the settings, and the category's weakest screens are grids of instructions. A person who sees the result first knows at once whether the agent is worth keeping.

### Quiet until needed

**Only what needs the person asks for attention; everything that went well is one calm line.** A failure or a lost connection is the loudest thing on the screen and carries its one fix, named with the app. Counts, timestamps and routine runs recede.

The trade-off: showing every status at equal weight looks thorough. But an occasional visitor scans for one thing: is anything broken? If the answer is buried among successes, the broken agent keeps failing while the person is away.

### Show the work

**Every run tells what it did as plain sentences, with links to the items it touched.** Identifiers, action names and versions exist behind Details, never on the main path.

The trade-off: a raw log is complete and needs no writing. But trust in an agent comes from seeing its actions in the person's own words and checking them in the app with one click. A step the person cannot read is a step they cannot trust.

### Describe, then refine

**A sentence starts everything; forms are for adjusting a draft, not for building one.** Creation asks at most a few questions, one at a time, and returns a draft that reads like the chore. Editing happens in place on that draft.

The trade-off: a builder gives full control from the first screen. But the target user lacks the workflow skill a builder needs (the brief's problem), and a draft they can read and correct gives control without asking them to design.
