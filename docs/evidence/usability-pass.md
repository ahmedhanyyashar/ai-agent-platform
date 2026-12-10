# Usability pass with a real model

Stack: development stack, real model. Provider google, model `gemini-3.5-flash` as configured (the provider's quota message names it `gemini-3.6-flash`), free-tier key, development database (`docker/compose.test.yaml`), creation path `startSession` as the application runs it. Script: `pnpm eval:usability`. Date: 2026-12-10.

The fixed scenarios are the 50 reference prompts in `ops/evaluation/draft-prompts.json`, each run once. The briefing evaluation (`pnpm eval:briefing`) calls no model and has no model output to rate.

## Rule

First-response wait: time from prompt submit to first question or draft, p95 20 s or less, normal load, prompt up to 1,000 characters. Rating: pass when the wait is 20 s or less; the reason also notes how usable the first question is.

## Scenarios p01 to p20 (20 of 50, configured model)

All 20 ended in a first question (no draft within the first call), so the wait measured is the time to the first question.

| Scenario | Output                              | Wait   | Rating | Reason                                                                                               |
| -------- | ----------------------------------- | ------ | ------ | ---------------------------------------------------------------------------------------------------- |
| p01      | [p01.json](usability-pass/p01.json) | 2.9 s  | pass   | Asks code host and channel; the prompt already names the repository.                                 |
| p02      | [p02.json](usability-pass/p02.json) | 2.2 s  | pass   | Asks how to implement (Action, script, no-code), not what the agent should do.                       |
| p03      | [p03.json](usability-pass/p03.json) | 3.0 s  | pass   | Same implementation question.                                                                        |
| p04      | [p04.json](usability-pass/p04.json) | 2.4 s  | pass   | Asks the git host; the prompt says pull requests and Slack.                                          |
| p05      | [p05.json](usability-pass/p05.json) | 2.3 s  | pass   | Implementation question.                                                                             |
| p06      | [p06.json](usability-pass/p06.json) | 3.4 s  | pass   | Answers "I do not have access to your Slack workspace"; wrong for an agent that has the Slack skill. |
| p07      | [p07.json](usability-pass/p07.json) | 3.1 s  | pass   | Implementation question (Zapier, GitHub Actions).                                                    |
| p08      | [p08.json](usability-pass/p08.json) | 2.3 s  | pass   | Asks the user to paste the Notion page; the agent could read it.                                     |
| p09      | [p09.json](usability-pass/p09.json) | 4.0 s  | pass   | Implementation question.                                                                             |
| p10      | [p10.json](usability-pass/p10.json) | 10.9 s | pass   | Slowest; asks the mail service with 8 options.                                                       |
| p11      | [p11.json](usability-pass/p11.json) | 5.2 s  | pass   | Asks whether to draft a template or write a script.                                                  |
| p12      | [p12.json](usability-pass/p12.json) | 3.9 s  | pass   | Asks the mail provider.                                                                              |
| p13      | [p13.json](usability-pass/p13.json) | 2.1 s  | pass   | Asks the platform (Drive, SharePoint, S3).                                                           |
| p14      | [p14.json](usability-pass/p14.json) | 2.4 s  | pass   | Asks chat platform and document tool.                                                                |
| p15      | [p15.json](usability-pass/p15.json) | 3.6 s  | pass   | Asks for the document text; reasonable.                                                              |
| p16      | [p16.json](usability-pass/p16.json) | 3.0 s  | pass   | Asks the chat platform.                                                                              |
| p17      | [p17.json](usability-pass/p17.json) | 3.1 s  | pass   | Asks the chat platform; options include WhatsApp.                                                    |
| p18      | [p18.json](usability-pass/p18.json) | 4.7 s  | pass   | Asks the repository and set-up method.                                                               |
| p19      | [p19.json](usability-pass/p19.json) | 2.8 s  | pass   | Asks calendar and mail service.                                                                      |
| p20      | [p20.json](usability-pass/p20.json) | 5.0 s  | pass   | Implementation question; Jira is not in the catalog and the question does not say so.                |

Wait over the 20 runs: median 3.0 s, p95 5.2 s, maximum 10.9 s (one run each, so the p95 is indicative). The first-response wait requirement holds on this sample.

## Scenarios p21 to p50 (30 of 50)

Run later with other models, because the configured model had no quota left: p21 to p37 with `gemini-3.5-flash-lite` (17 runs), p38 to p50 with `gemini-3.1-flash-lite` (13 runs). Their timing is not the configured model's; both are lighter models. Each file records its model. 13 ended in a draft (p21, p22, p24 to p28, p30 to p33, p35, p37) and 17 in a first question. Rating rule as above (wait 20 s or less).

| Scenario | Output                              | Model          | Wait   | Rating | Reason                                                                                    |
| -------- | ----------------------------------- | -------------- | ------ | ------ | ----------------------------------------------------------------------------------------- |
| p21      | [p21.json](usability-pass/p21.json) | 3.5-flash-lite | 1.9 s  | pass   | Draft; Trello stated unsupported.                                                         |
| p22      | [p22.json](usability-pass/p22.json) | 3.5-flash-lite | 1.8 s  | pass   | Draft; Notion skill, Stripe stated unsupported.                                           |
| p23      | [p23.json](usability-pass/p23.json) | 3.5-flash-lite | 0.7 s  | pass   | Asks the address for the urgent mail; Zendesk not stated unsupported.                     |
| p24      | [p24.json](usability-pass/p24.json) | 3.5-flash-lite | 2.5 s  | pass   | Draft; chat skill, Salesforce stated unsupported.                                         |
| p25      | [p25.json](usability-pass/p25.json) | 3.5-flash-lite | 1.8 s  | pass   | Draft; documents skill, Dropbox stated unsupported.                                       |
| p26      | [p26.json](usability-pass/p26.json) | 3.5-flash-lite | 2.1 s  | pass   | Draft; GitHub skill, Twitter stated unsupported.                                          |
| p27      | [p27.json](usability-pass/p27.json) | 3.5-flash-lite | 1.9 s  | pass   | Draft; GitHub and Notion skills.                                                          |
| p28      | [p28.json](usability-pass/p28.json) | 3.5-flash-lite | 2.5 s  | pass   | Draft; Slack and documents skills.                                                        |
| p29      | [p29.json](usability-pass/p29.json) | 3.5-flash-lite | 0.9 s  | pass   | Asks the address for the action items; reasonable.                                        |
| p30      | [p30.json](usability-pass/p30.json) | 3.5-flash-lite | 2.0 s  | pass   | Draft; mail and Slack skills.                                                             |
| p31      | [p31.json](usability-pass/p31.json) | 3.5-flash-lite | 2.1 s  | pass   | Draft; GitHub skill.                                                                      |
| p32      | [p32.json](usability-pass/p32.json) | 3.5-flash-lite | 1.9 s  | pass   | Draft; Notion skill.                                                                      |
| p33      | [p33.json](usability-pass/p33.json) | 3.5-flash-lite | 2.4 s  | pass   | Draft; chat skill.                                                                        |
| p34      | [p34.json](usability-pass/p34.json) | 3.5-flash-lite | 3.3 s  | pass   | Asks the delivery channel; an option is a text file, not a catalog app.                   |
| p35      | [p35.json](usability-pass/p35.json) | 3.5-flash-lite | 2.5 s  | pass   | Draft; GitHub and mail skills.                                                            |
| p36      | [p36.json](usability-pass/p36.json) | 3.5-flash-lite | 0.9 s  | pass   | Asks manual or automatic trigger; a how-to-build question.                                |
| p37      | [p37.json](usability-pass/p37.json) | 3.5-flash-lite | 2.3 s  | pass   | Draft; Slack skill.                                                                       |
| p38      | [p38.json](usability-pass/p38.json) | 3.1-flash-lite | 0.7 s  | pass   | Asks the repository; reasonable.                                                          |
| p39      | [p39.json](usability-pass/p39.json) | 3.1-flash-lite | 1.1 s  | pass   | Asks where to create documents (Drive, Notion, GitHub Wiki); documents app not named.     |
| p40      | [p40.json](usability-pass/p40.json) | 3.1-flash-lite | 5.0 s  | pass   | Asks the user for the channel list; the agent can read it.                                |
| p41      | [p41.json](usability-pass/p41.json) | 3.1-flash-lite | 3.9 s  | pass   | Asks chat platform and manager address; reasonable.                                       |
| p42      | [p42.json](usability-pass/p42.json) | 3.1-flash-lite | 1.3 s  | pass   | Asks mail service and spreadsheet; Zapier and spreadsheet not stated unsupported.         |
| p43      | [p43.json](usability-pass/p43.json) | 3.1-flash-lite | 0.9 s  | pass   | Asks workspace and channel; one option is help setting up the integration (how to build). |
| p44      | [p44.json](usability-pass/p44.json) | 3.1-flash-lite | 10.8 s | pass   | Asks the platforms; catalog apps not named.                                               |
| p45      | [p45.json](usability-pass/p45.json) | 3.1-flash-lite | 1.1 s  | pass   | Asks the city; weather not stated unsupported.                                            |
| p46      | [p46.json](usability-pass/p46.json) | 3.1-flash-lite | 2.2 s  | pass   | Asks the repository; reasonable.                                                          |
| p47      | [p47.json](usability-pass/p47.json) | 3.1-flash-lite | 0.8 s  | pass   | Asks where to send the list; reasonable.                                                  |
| p48      | [p48.json](usability-pass/p48.json) | 3.1-flash-lite | 8.9 s  | pass   | Asks the chat platform; reasonable.                                                       |
| p49      | [p49.json](usability-pass/p49.json) | 3.1-flash-lite | 0.9 s  | pass   | Asks once or recurring; the prompt already says daily.                                    |
| p50      | [p50.json](usability-pass/p50.json) | 3.1-flash-lite | 15.9 s | pass   | Asks about a general strategy, not the task; LinkedIn not stated unsupported.             |

## Figures per model

| Model                                     | Runs | Wait median | Wait p95 | Maximum | Over 20 s | Pass     |
| ----------------------------------------- | ---- | ----------- | -------- | ------- | --------- | -------- |
| gemini-3.5-flash (configured, p01 to p20) | 20   | 3.0 s       | 5.2 s    | 10.9 s  | 0         | 20 of 20 |
| gemini-3.5-flash-lite (p21 to p37)        | 17   | 2.0 s       | 3.3 s    | 3.3 s   | 0         | 17 of 17 |
| gemini-3.1-flash-lite (p38 to p50)        | 13   | 1.3 s       | 15.9 s   | 15.9 s  | 0         | 13 of 13 |
| p21 to p50 together                       | 30   | 2.0 s       | 10.8 s   | 15.9 s  | 0         | 30 of 30 |
| All 50                                    | 50   | 2.4 s       | 10.8 s   | 15.9 s  | 0         | 50 of 50 |

All 50 pass the first-response wait requirement. One run per scenario, so every p95 is indicative. The p21 to p50 figures are not the configured model's timing; its figure is the first row. The slowest lighter-model runs (p50 15.9 s, p44 10.8 s, p48 8.9 s, all gemini-3.1-flash-lite) are the closest to 20 s; repeat them with the configured model.

## Findings on the first questions

- The model asks how to build the automation (script, Zapier, GitHub Actions) in 9 of 20 outputs (p01, p02, p03, p05, p07, p09, p11, p18, p20); the product builds the agent itself, so these questions do not help the user. Likely cause: the clarification instruction in `src/modules/creation/clarify.ts` does not mention the catalog apps or that the agent runs them.
- p06 and p08 tell the user the model has no access, though the agent will have it.
- p20 does not say Jira is outside the catalog.
- p01 to p20: no scenario reached a draft in one call, so the draft rubric (`ops/evaluation/draft-rubric.ts`) scored none of them.
- p21 to p50: 13 drafts, all accepted by the rubric (0 failures), each with the expected catalog apps. The 5 drafts for prompts naming an unsupported app (p21, p22, p24, p25, p26) state it. The model is not the configured one, so the draft quality share is not measured for the configured model.
- Unsupported apps in first questions: p20, p23 (Zendesk), p42 (Zapier, spreadsheet), p45 (weather) and p50 (LinkedIn) are asked as ordinary questions; none says the app is outside the catalog (5 of 5).
- Questions that ask how to build: 11 of the 37 first questions (9 in p01 to p20; p36 and p43 in p21 to p50). p39, p42 and p44 ask for a platform where the catalog apps could be named.
- Questions the agent could answer itself or that are off the task: p40 (channel list), p49 (prompt already says daily), p50 (strategy).
- The lighter models reach a draft in one call in 13 of 30 runs; the configured model in 0 of 20. This is a model difference.

## What did not run

- p21 to p50 with the configured model: the provider returned HTTP 429 after 20 successful calls (free-tier quota; a daily limit applies). They were run with the two lighter models above instead. Run `pnpm eval:usability` with a key that has quota, after removing p21 to p50, to get the configured model's timing and drafts.
- Answering the first question and reaching the draft, the draft wording and the chat answers with the real model: not run (call count; the quota is spent).
- Staging, recruited users: not in scope.

## Main journey on phone and desktop width

Development stack, `CI=1 npx playwright test` on projects `chromium` (desktop, 1280 px default) and `narrow` (360 x 740, touch). Specs: sign-in, agents, dashboard, runs, layout, privacy, draft, connections, connect, schedule. Draft specs script the model at the route, so they check the screens, not the model. Not run: creation and chat specs, which expect no model and the key is set.

- 31 of 34 passed in the first run; the 3 failures (chromium agents, schedule x2) were timeouts on the first cold development build and passed on one rerun (3 of 3). The same specs passed at the narrow width in the first run. Final: 34 of 34.
- Layout: no page scrolls sideways at 360 px (`layout.spec.ts`, narrow and chromium).
- The first cold page load on the development server takes about 30 s; not a production figure.
- The specs do not walk creation with the real model; the journey from prompt to first question with the real model is the part rated above.
