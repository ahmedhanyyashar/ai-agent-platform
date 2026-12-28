# Known limitations

What the product does not do yet, or does only in part. Each item is a stated boundary, not a hidden defect.

## Model and runs

- Automated tests use a scripted reasoning service. The real model (Gemini, `gemini-3.5-flash`) was run only for the first question or draft of creation on the 50 reference prompts: 20 with the configured model, 30 with `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`. Answering the first question through to a draft, the draft wording, chat answers and run results with the real model are not checked beyond manual use.
- The configured model often asks how to build the automation (script, Zapier) rather than what the agent should do, and does not say when a named app is outside the catalog.
- The model call uses a free-tier Gemini key. The free tier may use prompts to improve the provider's products, so real users' data should not go through it. Its daily quota is small (the usability pass got HTTP 429 after 20 calls); a spent quota fails the call (after the gateway's retries), so creation, chat and runs fail until the quota resets.
- A demo account is answered by a script: it reads the sample apps and lists what it read, does not follow the agent's instructions, performs no write action, and drafts one of the four templates whatever the description says.
- A global daily run cap stops new runs before the key's daily allowance is spent. Its value stays unset until the key's limit is known.
- Model output is not deterministic: the product guarantees the structure of a result and the permissions of a run, not its truth.

## Measured figures

Measured on the development stack, not on a deployed service.

- First question or draft with the real model, one run per prompt: median 2.4 s, 95th percentile 10.8 s, longest 15.9 s over the 50 reference prompts; 95th percentile 5.2 s on the 20 run with the configured model.
- Accessibility: 0 failures on 88 automated audits. The manual keyboard and screen-reader passes were not run.
- Browsers: 82 journey tests passed on chromium, firefox, webkit and the 360 px width.
- Recovery drills: worker crash, lease expiry, every interrupted run reaching an end and restore from a backup passed.
- Cost: 0.002718 USD per completed run against a ceiling of 0.004 USD, with scripted token usage.
- Drafts: 46 of 50 accepted without a structural edit (92%, target 85%) with a scripted model, so this checks the harness, not draft quality.
- Briefing: 37 of 37 statements traced to a run record over 21 histories.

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
- The tour and the user guide have had no screen reader pass and no first-time user test. The guide, its code tour included, is public: it shows excerpts of the source to anyone who can open the site.
- English only. The web interface works down to 360 pixels wide; there are no native apps.
- No payments or published plans.

## Operations

- One worker process starts about 80 runs a second, so 99% of due runs start within 60 seconds only up to 4800 runs a minute per process. A burst of 10000 runs on one process starts 17.2% within 60 seconds; it needs at least 3 worker processes.
- During that 10000-run burst the dashboard answers at a p95 of 4.77 seconds against a target of 2 seconds; after the burst it is 1.66 seconds.

- The hosting provider, a staging environment and a load test at scale are not done. Scheduling with several instances is tested with two schedulers, not at scale.
- The staging design runs the web service at zero minimum instances and the gateway and worker service at one always-running instance with CPU always allocated, about 60 USD a month with the database on (see [ops/infra](../ops/infra/README.md)). A stopped database (`database_activation_policy = "NEVER"`) must be started before a demo; while it is down, scheduled runs wait and the scheduler retries with a growing pause up to 2 minutes.
- The privacy wording is provisional until it is reviewed.
- The browser journeys and the full-surface accessibility audit (`pnpm test:e2e`) run on a developer machine on chromium only; the firefox, webkit and 360 px projects are added when the `CI` variable is set. The CI workflow does not run them, because they need the web application, the worker, the gateway and a migrated development database. The component-level accessibility checks do run in CI with the unit tests.
- Webkit is supported, with a longer wait in end-to-end tests.
- A few screens differ from the wireframes and previews on purpose; for example Create agent sits in the primary navigation.
