# Agent detail (SRF-6)

```
+--------------------------------------------------+
| Inbox summary  *Active*  [Run now] [Pause] [More] |
| Next run: Mon 09:00        Last run: *Completed*  |
+--------------------------------------------------+
| Objective / Instructions / Output format   [Edit] |
| Skills and apps   Mail *Connected*  Chat *Needs*  |
| Schedule  Weekly Mon, Wed 09:00      [Change]     |
| Versions  <read only list>   Chat  <open chat>    |
| Recent runs  <list, link to all runs>             |
+--------------------------------------------------+
```

- Content: status, next due time and last scheduled outcome (FR-40), configuration, skills with their apps, schedule, versions, recent runs, a browsing skill's allowed sites (FR-81) (UX-8, UX-11).
- Actions: Run now (refusals per PAT-11), Pause or Resume, Edit, change schedule (PAT-9), Delete under More with confirmation (PAT-6), open chat.
- States: error with retry; partial when recent runs fail to load; paused and needs connection are shown as statuses (PAT-4).
- Data: agent, versions, schedule, runs, connections.
- Narrow: sections stacked with a jump list at the top. Elements: DS-5, DS-8, DS-9, DS-14.

Reviewed against: 7c46060
