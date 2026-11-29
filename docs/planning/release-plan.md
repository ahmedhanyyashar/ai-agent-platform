## Releases

| Release   | Increments | Contains                                                                                                                                                                                                                                                                                    |
| --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Release 1 | 1 to 6     | Everything in capabilities marked release 1: account, creation, management, connections, scheduling, runs, results, chat, dashboard, usage limits, operations, the sample workspace with demo accounts, four templates, the privacy notice and terms, adapters for GitHub, Slack and Notion |
| Release 2 | 7          | Browsing for agents behind a feature switch; the Gmail, Google Calendar, Google Docs, Outlook and Reddit adapters behind Google's verification                                                                                                                                              |

## Exposure and rollback

- Each increment is deployed to staging first. Production exposure after the release review (SL-44) is the demonstration: visitors use demo accounts on the sample workspace, and only the owner's account connects real apps (D-33, D-34). Opening to real users waits for per-action approval (D-19). A global daily run cap (P-16) stops runs before the free model allowance is spent.
- Releases are rolling, with data changes in two steps so the previous version keeps working. Rolling back means redeploying the previous version.
- Workers drain before a release so their leases hand back cleanly.
- Browsing ships behind a switch, off until its suites are green (SL-46).

## Readiness work

| Item                                                                     | Slice | Evidence                                              |
| ------------------------------------------------------------------------ | ----- | ----------------------------------------------------- |
| Runbooks and alerts for every signal                                     | SL-42 | Each alert has a runbook entry; a tabletop run        |
| Backup, restore and failover drilled                                     | SL-36 | Recorded drills                                       |
| Provider, region and reasoning service confirmed against data protection | SL-43 | Review record                                         |
| Every quality target has its evidence                                    | SL-44 | Release review record                                 |
| Support path                                                             | SL-42 | Named contact and a way for users to reach it (CR-19) |
| Accepted risks                                                           | SL-44 | Includes the exfiltration risk of CR-9                |

Reviewed against: 7c46060
