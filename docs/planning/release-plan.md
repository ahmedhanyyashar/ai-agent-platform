## Releases

| Release   | Increments | Contains                                                                                                                                                      |
| --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Release 1 | 1 to 6     | Everything in capabilities marked release 1: account, creation, management, connections, scheduling, runs, results, chat, dashboard, usage limits, operations |
| Release 2 | 7          | Browsing for agents behind a feature switch                                                                                                                   |

## Exposure and rollback

- Each increment is deployed to staging first. Production exposure after the release review (SL-44) starts with the team and invited users, then widens. The audience and its size are a product decision.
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
