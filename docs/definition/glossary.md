One meaning per term. Do not use the listed alternatives.

| Term                  | Definition                                                                                                                                         | Avoid           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Agent                 | A saved, user-owned definition of one recurring task using connected apps, and the thing that carries it out when run.                             | bot, assistant  |
| Objective             | One sentence stating what an agent must achieve.                                                                                                   | aim             |
| Instructions          | The ordered guidance an agent follows to reach its objective.                                                                                      | directions      |
| Prompt                | The plain-language description a user submits to create an agent.                                                                                  | query           |
| Skill                 | A named ability of an agent, chosen from the actions of an app in the catalog and scoped to them.                                                  | tool, plugin    |
| App                   | An external service the platform can integrate with (for example a mail or chat service).                                                          | integration     |
| Connection            | A user's authorization granting the platform access to one app on the user's behalf.                                                               | integration     |
| Needs connection      | State of an agent that requires an app the user has not connected or whose connection is no longer valid.                                          | broken          |
| Schedule              | The rule for when an agent runs automatically: manual only, once, or recurring.                                                                    | cron            |
| Run                   | One execution of an agent, manual or scheduled.                                                                                                    | job             |
| Run event             | One recorded step inside a run (action, app, outcome, time).                                                                                       | log line        |
| Result                | The final output of a completed run, in the agent's output format.                                                                                 | response        |
| Output format         | The ordered named sections an agent's result must contain, each typed as text, list, table or links.                                               | schema          |
| Creation session      | The interaction that turns a prompt, and any clarification answers, into a draft agent.                                                            | wizard          |
| Clarification         | A question the platform asks during a creation session to remove ambiguity.                                                                        | follow-up       |
| Draft                 | A generated configuration not yet saved. A draft is not an agent and nothing executes from it.                                                     | preview         |
| Chat                  | A conversation between the user and one agent about that agent's work.                                                                             | assistant chat  |
| Briefing              | A generated summary of the user's recent agent activity shown on the dashboard.                                                                    | digest          |
| Plan                  | The set of usage limits applied to an account.                                                                                                     | tier            |
| Quota                 | One limit in a plan, such as agents held or runs per month.                                                                                        | allowance       |
| Operator              | A member of the team running the platform.                                                                                                         | admin           |
| User                  | The person who owns an account and uses the product.                                                                                               | customer        |
| Account               | The record that holds one user's agents, connections, runs and plan. One account belongs to one user in release 1.                                 | profile         |
| Owner                 | The user whose account holds an agent or connection.                                                                                               | -               |
| Configuration version | One saved state of an agent's configuration. Each run records the version it used.                                                                 | revision        |
| Reason code           | A fixed label stating why a run failed or was skipped.                                                                                             | error code      |
| Output reference      | A link to an item a run produced in an app.                                                                                                        | artifact        |
| Transient failure     | A failure expected to clear without user action, such as a timeout, rate limiting, or temporary unavailability of an app or the reasoning service. | temporary error |
| Ambiguity             | A missing or conflicting detail in a prompt that would change the skills, apps, schedule or output format of the draft.                            | vagueness       |
| Sample workspace      | A set of simulated apps (mail, documents, chat) over seeded data, shaped like the real apps, that every account can use.                           | demo data       |
| Demo account          | A throwaway account created by Try the demo, with a fresh sample workspace, deleted after its lifetime (P-18).                                     | guest           |
| Template              | A ready-made prompt that starts a creation session for a common chore.                                                                             | preset          |
| Run cap               | The most runs the platform starts in one UTC day (P-16), regardless of account.                                                                    | throttle        |
