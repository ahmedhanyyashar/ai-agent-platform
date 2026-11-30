Why the product is worth pursuing and how it wins and earns: the strategy, its objectives, the business model, pricing, positioning, go-to-market, the release scope and the decision.

## Strategy

Strategy for Agent Platform: what is going on, where the product plays, how it wins and what it deliberately leaves alone. The brief states the problem and the users ([brief](../discovery/brief.md)).

### Diagnosis

Professionals and solo operators repeat chores that cross several apps: read mail, check a repository, summarize, file, tell someone. Automation builders could do this, but they ask the user to design a workflow, map fields and debug triggers, and the people with the chore do not have that skill and will not acquire it for a ten-minute task. Assistants that chat do not act on a schedule. What makes it hard is trust as much as capability: an agent that acts unattended on a person's mail and documents must be visible while it works, limited to what the person allowed and cheap enough to run every day. Model output is also non-deterministic, so the product can guarantee structure and permissions but not truth (A-6).

### Guiding policy

Turn a plain-language description into a small, reviewed agent that runs on a schedule inside the permissions the user approved, and show every step it takes.

### Where to play

- **Segment.** Non-technical professionals and solo operators with recurring digital chores (A-1). One account is one person; there are no teams (A-2).
- **Job.** Get a recurring chore done across apps without building a workflow.
- **First channel.** A public showcase: a repository page with a demonstration, a post, and a "Try the demo" sign-in into a sample workspace ([go-to-market](strategy.md#go-to-market)).
- **Apps first.** Slack, Notion and GitHub for real, plus seeded sample apps that stand in for mail, documents and chat in the demonstration. Google apps and Outlook follow in release 2 behind Google's verification.

### How to win

- **Plain words in, agent out.** Creation asks at most a few questions, then shows a draft the user reviews before anything can run (D-14).
- **Every step visible.** Each run keeps an event log of the actions taken, with links, and a failed run says why in plain words (FR-47).
- **Bounded by construction.** An agent can do only what its saved skills allow, enforced outside the model, and credentials never reach the model (NFR-7, NFR-20).
- **Cheap to run.** Per-run budgets and a daily run cap keep the cost of a run below the ceiling (P-15, P-16), so a free plan is sustainable.

### Coherent actions

1. Build the walking skeleton and the isolation and credential foundations first, because trust is the product.
2. Ship in increments, with the scope fixed at each increment gate; the product is demonstrable once sign-in and the agent module exist.
3. Run release 1 on free-tier services and a free-tier model key, with a seeded sample workspace so no real user data reaches the model.
4. Keep one operator able to run the service: failures explain themselves, the operator console shows metadata only, and sign-ups pause when support backs up (P-17).
5. Draft the paid plan and the go-to-market now, unpublished, so opening to real users needs no rework.

### Not pursued

Teams and shared workspaces, an agent marketplace, event and webhook triggers, native mobile apps, user-written apps, a published paid plan, per-action approval and undo in release 1, and several languages. Each has its reason and trigger in [scope](strategy.md#scope).

## Objectives

What success means, in numbers. Each objective has a measure, a baseline, a target and a date. Quality targets (`NFR`) and parameters (`P`) are defined in the definition ([quality](../definition/requirements.md#quality)).

### Vision

Anyone with a recurring chore across their apps can describe it in plain words and have an agent do it on schedule, with every step visible.

### North Star

**Weekly active agents**: agents with at least one completed scheduled run in the past 7 days. It counts value delivered (a chore done without the user present) rather than sign-ups. Target: 50, twelve months after release 1; baseline 0.

Input metrics that move it:

| Input                               | Measure                                                     | Drives |
| ----------------------------------- | ----------------------------------------------------------- | ------ |
| Agents created                      | First sessions that save an agent within 10 minutes         | OBJ-1  |
| Agents that run on time and succeed | Scheduled runs started on time; completed runs among starts | OBJ-2  |
| Agents that stay                    | Agents still running on schedule 4 weeks after saving       | OBJ-4  |

### Objectives

Dates are counted from release 1. A baseline of none means the product has no earlier measurement.

| ID    | Objective                                                          | Measure                                                                 | Baseline | Target         | Date         | Assumes |
| ----- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- | -------- | -------------- | ------------ | ------- |
| OBJ-1 | A non-technical user gets a working agent from a plain description | First sessions that save an agent within 10 minutes                     | none     | 60% or more    | 3 months     | A-1     |
| OBJ-2 | Agents run reliably without the user present                       | Share of scheduled runs started on time                                 | none     | NFR-3          | 3 months     | A-8     |
| OBJ-3 | Users stay in control and can see what agents did                  | Runs with a complete event log; actions taken outside configured skills | none     | NFR-15, NFR-20 | at release 1 | A-5     |
| OBJ-4 | Agents become habitual                                             | Users with a scheduled agent still running 4 weeks later                | none     | 40% or more    | 12 months    | A-3     |
| OBJ-5 | Cost per completed run is sustainable                              | Average variable cost per completed run                                 | none     | NFR-16         | at release 1 | A-15    |

### Leading and lagging measures

| Objective | Leading                                        | Lagging                                           |
| --------- | ---------------------------------------------- | ------------------------------------------------- |
| OBJ-1     | Share of creation sessions that reach a draft  | Agents saved within 10 minutes of the first visit |
| OBJ-2     | Claim lag at round times                       | Share of scheduled runs started on time           |
| OBJ-3     | Share of runs with a complete event log        | Actions outside configured skills found in audits |
| OBJ-4     | Agents with a scheduled run in the last 7 days | Agents still running after 4 weeks                |
| OBJ-5     | Model calls per run against the budget         | Average cost per completed run                    |

### Experience goals

Measured with the HEART categories: happiness (a short rating after a result), engagement (runs per active agent), adoption (agents saved per first session), retention (OBJ-4) and task success (the learnability test, NFR-13).

## Business model

How the product sustains itself, and what it costs to serve one unit of use. Prices are in [pricing](strategy.md#pricing).

### Model

| Element           | Content                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Segments          | Non-technical professionals and solo operators with recurring digital chores                                                                                             |
| Value proposition | Describe a chore in plain words and get an agent that does it across your apps, on a schedule, with every step visible                                                   |
| Channels          | A repository page with a demonstration, a post, a "Try the demo" sign-in ([go-to-market](strategy.md#go-to-market))                                                      |
| Revenue           | Release 1: none. Later: a monthly subscription for a plan with more agents and runs, and a bring-your-own model key for users who want their data kept off the free tier |
| Cost structure    | Hosting (web application, worker, gateway, store), model calls, the support time of one operator. Release 1 runs on free tiers at 0 USD a month                          |
| Key metrics       | Weekly active agents (North Star), cost per completed run, scheduled runs started on time ([objectives](strategy.md#objectives))                                         |
| Unfair advantage  | None claimed. The product earns its place by being quicker to a working agent than a workflow builder and by showing each step                                           |

### Cost to serve

- **Release 1.** Hosting and the store use free tiers. Model calls use a free-tier key, so the money cost is 0 and the limit is the key's daily request allowance. A global daily run cap stops new runs before the allowance is spent (P-16, BR-32), so no cost can appear.
- **Per unit.** The ceiling is 0.004 USD per completed run (P-15), the paid-equivalent price of the model calls of one run, so the number holds when the product moves to a paid key.
- **Paid plan check.** The draft Pro plan holds 1,000 runs a month at 12 USD. At the ceiling the model cost is 1,000 × 0.004 = 4 USD, a margin of about 67% before hosting and support, above the 65% floor.
- **At ten times the use.** The run cap holds the use at the key's allowance in release 1. For real users the cost grows with runs, model calls per run and retained history; per-run budgets and the retention window (P-5) bound the last two.
- **Support.** One operator, best effort. Sign-ups pause while more than 20 support items are open (P-17), which bounds the support load.

### What would make it unprofitable

Model calls per run above the budget, a paid model price above the ceiling, or support time per user above what one operator can give. Each is measured (NFR-16, the operator console) and has a lever: budgets, the run cap, the sign-up pause.

### Viability

Release 1 is a showcase and costs nothing, so there is no runway to protect. The business is viable when the draft Pro plan can be published without changing the design: the margin above holds, quotas exist (CAP-10) and the data-protection obligations are met ([decision](strategy.md#decision)).

## Pricing

The monetisation model, the plans and the evidence behind them.

### Model

A subscription per account. A free plan caps cost while habit forms (A-3); a paid plan raises the agent and run quotas. No payment is taken in release 1 and the paid plan is not published.

### Plans

| Plan | Price          | Agents | Runs per month | Status                 |
| ---- | -------------- | ------ | -------------- | ---------------------- |
| Free | 0              | 3      | 100            | Published in release 1 |
| Pro  | 12 USD a month | 20     | 1,000          | Drafted, not published |

The free quotas are P-7 and P-8. A demo account has the free plan for 24 hours (P-18). Quotas are set so that a free model key holds: together with the daily run cap (P-16) they bound the model calls per day.

### Trial

None. The free plan is the trial, and the demo is the first contact.

### Willingness to pay

No evidence exists yet. The prices are assumptions drawn from the cost to serve ([business-model](strategy.md#business-model)): the Pro price gives a margin above 65% at the run cost ceiling. They are tested after release 1 with a landing page that shows the Pro plan and counts clicks, before any payment is built.

### Bring your own key

Users who do not want their prompts on the free model tier can supply their own model key. This is the recorded path for real users and is not part of release 1.

## Positioning

How the product is described and why it is believable.

| Element         | Content                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Category        | AI agents for everyday work                                                                                                                                                          |
| Target customer | Non-technical professionals and solo operators with recurring digital chores (A-1)                                                                                                   |
| Alternatives    | Automation builders that need workflow skills (the problem of the [brief](../discovery/brief.md)); doing the chore by hand; chat assistants that answer but do not run on a schedule |
| Unique value    | A working agent from a plain description, running on a schedule across the user's apps, with every step visible                                                                      |
| Why believable  | A live demonstration on a sample workspace; every run shows its events and actions with links; permissions are enforced outside the model                                            |

### Core message

Describe a chore in plain words and get an agent that does it across your apps, on a schedule, with every step visible.

### Against the alternatives

| Alternative         | What it asks of the user                      | What this product does instead            |
| ------------------- | --------------------------------------------- | ----------------------------------------- |
| Automation builders | Design a workflow, map fields, debug triggers | Describes the chore; reviews a draft      |
| Doing it by hand    | Time, every time                              | Runs on schedule without the user         |
| Chat assistants     | Ask each time; no actions on a schedule       | Acts on a schedule; chat only reads (D-3) |

## Go-to-market

How the first users find the product and what one operator can support.

### Motion

Self-serve. Nobody sells; a visitor tries the demo, and a person who wants more asks through the support contact.

### First channels

| Channel                          | Use                                                                                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository page                  | A README with a demonstration recording, the core message and a link to the demo                                                                                      |
| A post on a professional network | The story of the product and the demo link                                                                                                                            |
| "Try the demo"                   | A sign-in that creates a throwaway account with a fresh sample workspace, deleted after 24 hours (P-18). No password, no real data, no connection to real apps (D-33) |

### Launch

Release 1 is announced when the demonstration works end to end on the sample workspace with the four templates. The product is demonstrable once sign-in and the agent module are done; the announcement waits for the release review. Real users are not opened in release 1: the owner connects real apps, and the trigger to open is per-action approval (D-19).

### Support and operations

- One operator, best effort, no promised response time.
- Support goes through repository issues and one contact address. The operator console shows failures and metadata, never content (BR-28).
- Sign-ups pause while more than 20 support items are open (P-17) and resume at or below it (D-36).
- The privacy notice and terms are public pages that state that the sample workspace is the only data processed and that the model tier is a free tier (D-25).

### Measures

Visitors who start the demo, demo accounts that save an agent, and weekly active agents ([objectives](strategy.md#objectives)).

## Scope

The smallest product that tests the value with real use, and what is outside it.

### Release 1

| In                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account and access, agent creation from a description, four ready-made templates, agent management, app connections, scheduling, runs and results with a links section, agent chat, dashboard, usage limits, operator console, audit trail, retention, suspension and account deletion |
| A seeded sample workspace (sample mail, documents and chat as simulated apps) and a "Try the demo" sign-in that creates a throwaway account, deleted after 24 hours                                                                                                                    |
| Real adapters for GitHub first, then Slack and Notion, connectable by the owner's account only                                                                                                                                                                                         |
| Privacy notice and terms pages, a daily run cap and a sign-up pause                                                                                                                                                                                                                    |

### Release 2

Browsing for agents behind a switch, and the Gmail, Google Calendar, Google Docs and Outlook adapters behind Google's verification (restricted scopes: 100 lifetime users while unverified, consent expiring after 7 days in testing mode).

### Out, with reason and trigger

| Item                                                 | Reason                                                           | Trigger to reconsider               |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------- |
| Teams, shared workspaces, sharing                    | Ownership rules grow; there is no business yet                   | The product becomes a business      |
| Event and webhook triggers                           | A second way to start runs                                       | After release 1                     |
| Notifications outside the product                    | A separate capability                                            | Real users and a need shown         |
| Restoring earlier versions                           | Versions are kept for the audit trail only                       | Users ask for it                    |
| Undo of actions                                      | Apps rarely support it; the run log lists every action           | An app adds reversible actions      |
| Per-action approval                                  | Unattended runs cannot prompt; saving is the authorization       | Opening the product to real users   |
| Real users' data on the free model tier              | The free tier may use prompts to improve the provider's products | A bring-your-own model key          |
| Published paid plan, payments                        | No evidence of willingness to pay                                | A landing-page test after release 1 |
| Languages other than English                         | Reduces scope                                                    | A request from users                |
| Native mobile apps, user-written apps, a marketplace | Not needed to test the value                                     | Evidence of demand                  |

## Decision

### Decision

Commit. Build Agent Platform as a portfolio showcase now, with the strategy written as a real business plan so that it can become a business without rework.

- **Decided by:** the product owner.
- **Date:** 2026-11-28.

### Reasons

- The problem is real and unserved for people without workflow skills ([strategy](strategy.md#strategy)).
- The cost to serve fits the constraint: 0 USD a month in release 1 on free tiers, and a margin above 65% on the drafted paid plan ([business-model](strategy.md#business-model), [pricing](strategy.md#pricing)).
- The scope is the smallest product that tests the value with real use, and what waits has a trigger ([scope](strategy.md#scope)).

### Conditions

- No real user data passes through the free model tier; release 1 showcases on a sample workspace and only the owner connects real apps.
- A global daily run cap stops runs before any cost appears.
- The scope is fixed at each increment gate; there is no fixed date.

### What would change the decision

Cost per completed run staying above the ceiling after budgets, or no demand for the demonstration. Then the direction changes (back to the problem and the segment) or the project stops.
