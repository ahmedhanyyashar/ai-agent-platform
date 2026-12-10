# Known limitations

What the product does not do yet, or does only in part. Each item is a stated boundary, not a hidden defect.

## Model and runs

- Every reasoning-service path is tested with a scripted service. Answers of a real model service have not been checked beyond manual use.
- The model call uses a free-tier key. The free tier may use prompts to improve the provider's products, so real users' data should not go through it.
- A global daily run cap stops new runs before the key's daily allowance is spent. Its value stays unset until the key's limit is known.
- Model output is not deterministic: the product guarantees the structure of a result and the permissions of a run, not its truth.

## Apps

- Real adapters exist for GitHub, Slack and Notion. The GitHub adapter reads public repositories; writing needs the `public_repo` scope because the provider has no read-only scope for private ones.
- Gmail, Google Calendar, Google Docs, Outlook and browsing for agents are not built.
- Sample apps return seeded data, and their write actions only confirm.
- Revocation at the app is asked of the gateway only for apps that support it.

## Chat

- Chat answers from the agent's configuration, its recorded runs and, when an app is connected, a read-only run. It never writes and it does not stream.

## Product scope

- No teams, sharing or shared workspaces; one account owns its agents.
- No event or webhook triggers, no notifications outside the product, no restoring of earlier versions, no undo of actions and no per-action approval: saving an agent is its authorization.
- English only. The web interface works down to 360 pixels wide; there are no native apps.
- No payments or published plans.

## Operations

- The hosting provider, a staging environment and a load test at scale are not done. Scheduling with several instances is tested with two schedulers, not at scale.
- The staging design runs both services at zero minimum instances and a stopped database between demos. A scheduled run that comes due while no instance runs starts after the next request wakes the backend, and the database must be started before a demo.
- The privacy wording is provisional until it is reviewed.
- The browser journeys and the full-surface accessibility audit (`pnpm test:e2e`) run on a developer machine on chromium only; the firefox, webkit and 360 px projects are added when the `CI` variable is set. The CI workflow does not run them, because they need the web application, the worker, the gateway and a migrated development database. The component-level accessibility checks do run in CI with the unit tests.
- Webkit is supported, with a longer wait in end-to-end tests.
- A few screens differ from the wireframes and previews on purpose; for example Create agent sits in the primary navigation.
