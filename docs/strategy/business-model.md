How the product sustains itself, and what it costs to serve one unit of use. Prices are in [pricing](pricing.md).

## Model

| Element           | Content                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Segments          | Non-technical professionals and solo operators with recurring digital chores                                                                                             |
| Value proposition | Describe a chore in plain words and get an agent that does it across your apps, on a schedule, with every step visible                                                   |
| Channels          | A repository page with a demonstration, a post, a "Try the demo" sign-in ([go-to-market](go-to-market.md))                                                               |
| Revenue           | Release 1: none. Later: a monthly subscription for a plan with more agents and runs, and a bring-your-own model key for users who want their data kept off the free tier |
| Cost structure    | Hosting (web application, worker, gateway, store), model calls, the support time of one operator. Release 1 runs on free tiers at 0 USD a month                          |
| Key metrics       | Weekly active agents (North Star), cost per completed run, scheduled runs started on time ([objectives](objectives.md))                                                  |
| Unfair advantage  | None claimed. The product earns its place by being quicker to a working agent than a workflow builder and by showing each step                                           |

## Cost to serve

- **Release 1.** Hosting and the store use free tiers. Model calls use a free-tier key, so the money cost is 0 and the limit is the key's daily request allowance. A global daily run cap stops new runs before the allowance is spent (P-16, BR-32), so no cost can appear.
- **Per unit.** The ceiling is 0.004 USD per completed run (P-15), the paid-equivalent price of the model calls of one run, so the number holds when the product moves to a paid key.
- **Paid plan check.** The draft Pro plan holds 1,000 runs a month at 12 USD. At the ceiling the model cost is 1,000 × 0.004 = 4 USD, a margin of about 67% before hosting and support, above the 65% floor.
- **At ten times the use.** The run cap holds the use at the key's allowance in release 1. For real users the cost grows with runs, model calls per run and retained history; per-run budgets and the retention window (P-5) bound the last two.
- **Support.** One operator, best effort. Sign-ups pause while more than 20 support items are open (P-17), which bounds the support load.

## What would make it unprofitable

Model calls per run above the budget, a paid model price above the ceiling, or support time per user above what one operator can give. Each is measured (NFR-16, the operator console) and has a lever: budgets, the run cap, the sign-up pause.

## Viability

Release 1 is a showcase and costs nothing, so there is no runway to protect. The business is viable when the draft Pro plan can be published without changing the design: the margin above holds, quotas exist (CAP-10) and the data-protection obligations are met ([decision](decision.md)).
