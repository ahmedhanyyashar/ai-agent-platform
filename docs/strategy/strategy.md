Strategy for Agent Platform: what is going on, where the product plays, how it wins and what it deliberately leaves alone. The brief states the problem and the users ([brief](../discovery/brief.md)).

## Diagnosis

Professionals and solo operators repeat chores that cross several apps: read mail, check a repository, summarize, file, tell someone. Automation builders could do this, but they ask the user to design a workflow, map fields and debug triggers, and the people with the chore do not have that skill and will not acquire it for a ten-minute task. Assistants that chat do not act on a schedule. What makes it hard is trust as much as capability: an agent that acts unattended on a person's mail and documents must be visible while it works, limited to what the person allowed and cheap enough to run every day. Model output is also non-deterministic, so the product can guarantee structure and permissions but not truth (A-6).

## Guiding policy

Turn a plain-language description into a small, reviewed agent that runs on a schedule inside the permissions the user approved, and show every step it takes.

## Where to play

- **Segment.** Non-technical professionals and solo operators with recurring digital chores (A-1). One account is one person; there are no teams (A-2).
- **Job.** Get a recurring chore done across apps without building a workflow.
- **First channel.** A public showcase: a repository page with a demonstration, a post, and a "Try the demo" sign-in into a sample workspace ([go-to-market](go-to-market.md)).
- **Apps first.** Slack, Notion and GitHub for real, plus seeded sample apps that stand in for mail, documents and chat in the demonstration. Google apps and Outlook follow in release 2 behind Google's verification.

## How to win

- **Plain words in, agent out.** Creation asks at most a few questions, then shows a draft the user reviews before anything can run (D-14).
- **Every step visible.** Each run keeps an event log of the actions taken, with links, and a failed run says why in plain words (FR-47).
- **Bounded by construction.** An agent can do only what its saved skills allow, enforced outside the model, and credentials never reach the model (NFR-7, NFR-20).
- **Cheap to run.** Per-run budgets and a daily run cap keep the cost of a run below the ceiling (P-15, P-16), so a free plan is sustainable.

## Coherent actions

1. Build the walking skeleton and the isolation and credential foundations first, because trust is the product.
2. Ship in increments, with the scope fixed at each increment gate; the product is demonstrable once sign-in and the agent module exist.
3. Run release 1 on free-tier services and a free-tier model key, with a seeded sample workspace so no real user data reaches the model.
4. Keep one operator able to run the service: failures explain themselves, the operator console shows metadata only, and sign-ups pause when support backs up (P-17).
5. Draft the paid plan and the go-to-market now, unpublished, so opening to real users needs no rework.

## Not pursued

Teams and shared workspaces, an agent marketplace, event and webhook triggers, native mobile apps, user-written apps, a published paid plan, per-action approval and undo in release 1, and several languages. Each has its reason and trigger in [scope](scope.md).
