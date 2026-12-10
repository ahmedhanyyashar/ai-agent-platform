# Usability pass with a real model

Stack: development stack, real model. Provider google, model `gemini-3.5-flash` as configured (the provider's quota message names it `gemini-3.6-flash`), free-tier key, development database (`docker/compose.test.yaml`), creation path `startSession` as the application runs it. Script: `pnpm eval:usability`. Date: 2026-12-10.

The fixed scenarios are the 50 reference prompts in `ops/evaluation/draft-prompts.json`, each run once. The briefing evaluation (`pnpm eval:briefing`) calls no model and has no model output to rate.

## Rule

NFR-2: time from prompt submit to first question or draft, p95 20 s or less, normal load, prompt up to 1,000 characters. Rating: pass when the wait is 20 s or less; the reason also notes how usable the first question is.

## Scenarios run (20 of 50)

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

Wait over the 20 runs: median 3.0 s, p95 5.2 s, maximum 10.9 s (one run each, so the p95 is indicative). NFR-2 holds on this sample.

## Findings on the first questions

- The model asks how to build the automation (script, Zapier, GitHub Actions) in 9 of 20 outputs (p01, p02, p03, p05, p07, p09, p11, p18, p20); the product builds the agent itself, so these questions do not help the user. Likely cause: the clarification instruction in `src/modules/creation/clarify.ts` does not mention the catalog apps or that the agent runs them.
- p06 and p08 tell the user the model has no access, though the agent will have it.
- p20 does not say Jira is outside the catalog.
- No scenario reached a draft in one call, so the draft rubric (`ops/evaluation/draft-rubric.ts`) scored none of them; the NFR-19 share is not measured here.

## What did not run

- p21 to p50 (30 scenarios): the provider returned HTTP 429 after 20 successful calls (free-tier quota; the first message named a limit of 5 requests a minute, and calls paced at 26 s also failed from p21, so a daily limit applies as well). Their failed outputs were deleted, not rated. Run `pnpm eval:usability` again with a key that has quota; scenarios with a saved output are kept.
- Answering the first question and reaching the draft, the draft wording and the chat answers with the real model: not run (call count; the quota is spent).
- Staging, recruited users: not in scope.

## Main journey on phone and desktop width

Development stack, `CI=1 npx playwright test` on projects `chromium` (desktop, 1280 px default) and `narrow` (360 x 740, touch). Specs: sign-in, agents, dashboard, runs, layout, privacy, draft, connections, connect, schedule. Draft specs script the model at the route, so they check the screens, not the model. Not run: creation and chat specs, which expect no model and the key is set.

- 31 of 34 passed in the first run; the 3 failures (chromium agents, schedule x2) were timeouts on the first cold development build and passed on one rerun (3 of 3). The same specs passed at the narrow width in the first run. Final: 34 of 34.
- Layout: no page scrolls sideways at 360 px (`layout.spec.ts`, narrow and chromium).
- The first cold page load on the development server takes about 30 s; not a production figure.
- The specs do not walk creation with the real model; the journey from prompt to first question with the real model is the part rated above.
